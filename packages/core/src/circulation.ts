// 대출·반납·연장·예약. 규칙은 @r0/domain의 RULES를 따른다.
import {
  addDays,
  checkinSchema,
  checkoutSchema,
  dueDate,
  type Loan,
  loanSchema,
  overdueDays,
  type Reservation,
  reservationSchema,
  reserveSchema,
  RULES,
  suspensionUntil,
} from "@r0/domain";
import * as z from "zod/mini";

import type { Actor, Ctx } from "./context.ts";
import { countRow, many, newId, one, type Queryable } from "./db.ts";
import { DomainError } from "./errors.ts";
import { parseInput } from "./validate.ts";

const loanRowSchema = z.omit(loanSchema, { overdueDays: true });

const LOAN_SELECT = `select l.id, l.copy_id as "copyId", c.book_id as "bookId", b.title, b.author,
    l.patron_id as "patronId", p.name as "patronName", p.card_no as "cardNo",
    l.loaned_at as "loanedAt", l.due_at as "dueAt", l.returned_at as "returnedAt",
    l.renew_count as "renewCount",
    exists (select 1 from reservations r where r.book_id = c.book_id and r.status = 'waiting') as reserved
  from loans l
  join copies c on c.id = l.copy_id
  join books b on b.id = c.book_id
  join patrons p on p.id = l.patron_id`;

const RESERVATION_SELECT = `select r.id, r.book_id as "bookId", b.title, b.author, r.patron_id as "patronId",
    p.name as "patronName", p.card_no as "cardNo", r.status,
    case when r.status = 'waiting' then (
      select count(*) from reservations r2
      where r2.book_id = r.book_id and r2.status = 'waiting' and r2.created_at <= r.created_at
    ) end as position,
    r.copy_id as "copyId", r.created_at as "createdAt", r.ready_until as "readyUntil"
  from reservations r
  join books b on b.id = r.book_id
  join patrons p on p.id = r.patron_id`;

const patronRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.string(),
  status: z.string(),
  suspendedUntil: z.nullable(z.date()),
});

export type LoanFilter = "active" | "overdue" | "returned" | "all";
export type ReservationFilter = "active" | "waiting" | "ready" | "closed" | "all";

export function createCirculation(ctx: Ctx) {
  const { db } = ctx;

  async function loans(
    tx: Queryable,
    where: string,
    params: unknown[],
    order = "l.due_at asc",
  ): Promise<Loan[]> {
    const rows = await many(tx, loanRowSchema, `${LOAN_SELECT} ${where} order by ${order}`, params);
    const now = ctx.now();
    return rows.map((r) =>
      loanSchema.parse({
        ...r,
        overdueDays: overdueDays(new Date(r.dueAt), r.returnedAt ? new Date(r.returnedAt) : now),
      }),
    );
  }

  async function reservations(
    tx: Queryable,
    where: string,
    params: unknown[],
  ): Promise<Reservation[]> {
    return many(
      tx,
      reservationSchema,
      `${RESERVATION_SELECT} ${where} order by r.created_at`,
      params,
    );
  }

  /** 보관 기한이 지난 예약을 만료하고 그 책을 다음 사람에게 넘긴다. 정지 기간이 끝난 이용자를 되살린다. */
  async function maintenance(): Promise<void> {
    const now = ctx.now();
    await db.transaction(async (tx) => {
      const expired = await many(
        tx,
        z.object({ id: z.string(), copyId: z.nullable(z.string()), bookId: z.string() }),
        `update reservations set status = 'expired' where status = 'ready' and ready_until < $1
         returning id, copy_id as "copyId", book_id as "bookId"`,
        [now],
      );
      for (const r of expired) {
        if (r.copyId) await releaseCopy(tx, r.copyId, r.bookId, now);
      }
      await tx.query(
        `update patrons set status = 'active', suspended_until = null
         where status = 'suspended' and suspended_until is not null and suspended_until <= $1`,
        [now],
      );
    });
  }

  /** 돌아온 책: 기다리는 예약이 있으면 보관(held)하고 알림, 없으면 서가로 */
  async function releaseCopy(tx: Queryable, copyId: string, bookId: string, now: Date) {
    const next = await one(
      tx,
      z.object({ id: z.string(), patronName: z.string(), email: z.string(), title: z.string() }),
      `select r.id, p.name as "patronName", p.email, b.title from reservations r
       join patrons p on p.id = r.patron_id join books b on b.id = r.book_id
       where r.book_id = $1 and r.status = 'waiting' order by r.created_at limit 1`,
      [bookId],
    );
    if (!next) {
      await tx.query("update copies set status = 'available' where id = $1", [copyId]);
      return null;
    }
    const readyUntil = addDays(now, RULES.holdDays);
    await tx.query(
      "update reservations set status = 'ready', copy_id = $2, ready_until = $3 where id = $1",
      [next.id, copyId, readyUntil],
    );
    await tx.query("update copies set status = 'held' where id = $1", [copyId]);
    void ctx.hooks.onReservationReady?.({
      patronName: next.patronName,
      email: next.email,
      title: next.title,
      readyUntil,
    });
    return next.id;
  }

  async function activePatron(tx: Queryable, where: string, value: string) {
    const patron = await one(
      tx,
      patronRowSchema,
      `select id, name, email, role, status, suspended_until as "suspendedUntil" from patrons where ${where} = $1`,
      [value],
    );
    if (!patron)
      throw new DomainError("not_found", "이용자를 찾지 못했습니다.", {
        cardNo: "등록되지 않은 이용증 번호입니다.",
      });
    if (patron.status === "suspended") {
      const until = patron.suspendedUntil
        ? ` ${patron.suspendedUntil.toISOString().slice(0, 10)}까지`
        : "";
      throw new DomainError("forbidden", `연체로 대출이 정지된 이용자입니다${until}.`);
    }
    return patron;
  }

  async function checkout(input: unknown): Promise<Loan> {
    const { cardNo, copyId } = parseInput(checkoutSchema, input);
    await maintenance();
    const now = ctx.now();
    const loanId = await db.transaction(async (tx) => {
      const patron = await activePatron(tx, "card_no", cardNo);
      const active = await one(
        tx,
        countRow,
        "select count(*) as n from loans where patron_id = $1 and returned_at is null",
        [patron.id],
      );
      if ((active?.n ?? 0) >= RULES.maxLoans) {
        throw new DomainError(
          "conflict",
          `한 사람이 동시에 빌릴 수 있는 책은 ${RULES.maxLoans}권입니다.`,
        );
      }
      const overdue = await one(
        tx,
        countRow,
        "select count(*) as n from loans where patron_id = $1 and returned_at is null and due_at < $2",
        [patron.id, now],
      );
      if ((overdue?.n ?? 0) > 0)
        throw new DomainError("forbidden", "연체한 책을 먼저 반납해야 빌릴 수 있습니다.");
      const copy = await one(
        tx,
        z.object({ bookId: z.string(), status: z.string() }),
        `select book_id as "bookId", status from copies where id = $1`,
        [copyId],
      );
      if (!copy)
        throw new DomainError("not_found", "등록번호에 맞는 책이 없습니다.", {
          copyId: "등록되지 않은 등록번호입니다.",
        });
      if (copy.status === "held") {
        const hold = await one(
          tx,
          z.object({ id: z.string(), patronId: z.string() }),
          `select id, patron_id as "patronId" from reservations where copy_id = $1 and status = 'ready'`,
          [copyId],
        );
        if (!hold || hold.patronId !== patron.id) {
          throw new DomainError("conflict", "다른 이용자의 예약으로 보관 중인 책입니다.");
        }
        await tx.query("update reservations set status = 'fulfilled' where id = $1", [hold.id]);
      } else if (copy.status !== "available") {
        const reason: Record<string, string> = {
          on_loan: "이미 대출 중인 책입니다.",
          repair: "수리 중인 책입니다.",
          lost: "분실 처리된 책입니다.",
        };
        throw new DomainError("conflict", reason[copy.status] ?? "빌릴 수 없는 책입니다.");
      } else {
        // 같은 책을 예약해 둔 이용자가 서가의 다른 복본을 빌리면 그 예약을 마친다.
        await tx.query(
          "update reservations set status = 'fulfilled' where book_id = $1 and patron_id = $2 and status = 'waiting'",
          [copy.bookId, patron.id],
        );
      }
      const id = newId();
      await tx.query(
        "insert into loans (id, copy_id, patron_id, loaned_at, due_at) values ($1, $2, $3, $4, $5)",
        [id, copyId, patron.id, now, dueDate(now)],
      );
      await tx.query("update copies set status = 'on_loan' where id = $1", [copyId]);
      return id;
    });
    const [loan] = await loans(db, "where l.id = $1", [loanId]);
    if (!loan) throw new DomainError("unavailable", "대출 기록을 읽지 못했습니다.");
    return loan;
  }

  async function checkin(input: unknown): Promise<{ loan: Loan; heldFor: Reservation | null }> {
    const { copyId } = parseInput(checkinSchema, input);
    const now = ctx.now();
    const result = await db.transaction(async (tx) => {
      const open = await one(
        tx,
        z.object({ id: z.string(), patronId: z.string(), dueAt: z.date(), bookId: z.string() }),
        `select l.id, l.patron_id as "patronId", l.due_at as "dueAt", c.book_id as "bookId"
         from loans l join copies c on c.id = l.copy_id where l.copy_id = $1 and l.returned_at is null`,
        [copyId],
      );
      if (!open)
        throw new DomainError("not_found", "대출 중이 아닌 등록번호입니다.", {
          copyId: "대출 중이 아닌 등록번호입니다.",
        });
      await tx.query("update loans set returned_at = $2 where id = $1", [open.id, now]);
      const late = overdueDays(open.dueAt, now);
      const until = suspensionUntil(now, late);
      if (until) {
        await tx.query(
          `update patrons set status = 'suspended',
             suspended_until = greatest(coalesce(suspended_until, $2), $2) where id = $1`,
          [open.patronId, until],
        );
      }
      const heldId = await releaseCopy(tx, copyId, open.bookId, now);
      return { loanId: open.id, heldId };
    });
    const [loan] = await loans(db, "where l.id = $1", [result.loanId]);
    if (!loan) throw new DomainError("unavailable", "반납 기록을 읽지 못했습니다.");
    const heldFor = result.heldId
      ? ((await reservations(db, "where r.id = $1", [result.heldId]))[0] ?? null)
      : null;
    return { loan, heldFor };
  }

  async function renew(actor: Actor, loanId: string): Promise<Loan> {
    await db.transaction(async (tx) => {
      const [loan] = await loans(tx, "where l.id = $1", [loanId]);
      if (!loan || (actor.role === "patron" && loan.patronId !== actor.id)) {
        throw new DomainError("not_found", "연장할 대출을 찾지 못했습니다.");
      }
      if (loan.returnedAt) throw new DomainError("conflict", "이미 반납한 책입니다.");
      if (loan.overdueDays > 0)
        throw new DomainError("conflict", "연체 중인 책은 연장할 수 없습니다.");
      if (loan.renewCount >= RULES.maxRenewals) {
        throw new DomainError("conflict", `연장은 ${RULES.maxRenewals}번까지 할 수 있습니다.`);
      }
      if (loan.reserved)
        throw new DomainError("conflict", "다른 이용자가 예약한 책이라 연장할 수 없습니다.");
      await tx.query("update loans set due_at = $2, renew_count = renew_count + 1 where id = $1", [
        loanId,
        addDays(new Date(loan.dueAt), RULES.renewDays),
      ]);
    });
    const [loan] = await loans(db, "where l.id = $1", [loanId]);
    if (!loan) throw new DomainError("unavailable", "대출 기록을 읽지 못했습니다.");
    return loan;
  }

  async function reserve(actor: Actor, input: unknown): Promise<Reservation> {
    const { bookId } = parseInput(reserveSchema, input);
    await maintenance();
    const now = ctx.now();
    const id = await db.transaction(async (tx) => {
      await activePatron(tx, "id", actor.id);
      const book = await one(
        tx,
        z.object({ total: countRow.shape.n, available: countRow.shape.n }),
        `select (select count(*) from copies where book_id = $1 and status <> 'lost') as total,
                (select count(*) from copies where book_id = $1 and status = 'available') as available`,
        [bookId],
      );
      if (!book || book.total === 0)
        throw new DomainError("not_found", "예약할 수 있는 책이 없습니다.");
      if (book.available > 0) {
        throw new DomainError(
          "conflict",
          "서가에 대출 가능한 책이 있습니다. 예약 대신 자료실에서 바로 빌리세요.",
        );
      }
      const borrowing = await one(
        tx,
        countRow,
        `select count(*) as n from loans l join copies c on c.id = l.copy_id
         where l.patron_id = $1 and c.book_id = $2 and l.returned_at is null`,
        [actor.id, bookId],
      );
      if ((borrowing?.n ?? 0) > 0) throw new DomainError("conflict", "이미 빌려 간 책입니다.");
      const mine = await many(
        tx,
        z.object({ bookId: z.string() }),
        `select book_id as "bookId" from reservations where patron_id = $1 and status in ('waiting', 'ready')`,
        [actor.id],
      );
      if (mine.some((r) => r.bookId === bookId))
        throw new DomainError("conflict", "이미 예약한 책입니다.");
      if (mine.length >= RULES.maxReservations) {
        throw new DomainError(
          "conflict",
          `예약은 한 사람이 ${RULES.maxReservations}권까지 할 수 있습니다.`,
        );
      }
      const newIdValue = newId();
      await tx.query(
        "insert into reservations (id, book_id, patron_id, status, created_at) values ($1, $2, $3, 'waiting', $4)",
        [newIdValue, bookId, actor.id, now],
      );
      return newIdValue;
    });
    const [reservation] = await reservations(db, "where r.id = $1", [id]);
    if (!reservation) throw new DomainError("unavailable", "예약 기록을 읽지 못했습니다.");
    return reservation;
  }

  async function cancelReservation(actor: Actor, id: string): Promise<Reservation> {
    const now = ctx.now();
    await db.transaction(async (tx) => {
      const r = await one(
        tx,
        z.object({
          patronId: z.string(),
          status: z.string(),
          copyId: z.nullable(z.string()),
          bookId: z.string(),
        }),
        `select patron_id as "patronId", status, copy_id as "copyId", book_id as "bookId" from reservations where id = $1`,
        [id],
      );
      if (!r || (actor.role === "patron" && r.patronId !== actor.id)) {
        throw new DomainError("not_found", "취소할 예약을 찾지 못했습니다.");
      }
      if (r.status !== "waiting" && r.status !== "ready")
        throw new DomainError("conflict", "이미 끝난 예약입니다.");
      await tx.query("update reservations set status = 'cancelled' where id = $1", [id]);
      if (r.status === "ready" && r.copyId) await releaseCopy(tx, r.copyId, r.bookId, now);
    });
    const [reservation] = await reservations(db, "where r.id = $1", [id]);
    if (!reservation) throw new DomainError("unavailable", "예약 기록을 읽지 못했습니다.");
    return reservation;
  }

  async function listLoans(
    filter: LoanFilter = "active",
    q?: string,
    patronId?: string,
  ): Promise<Loan[]> {
    const params: unknown[] = [];
    const where: string[] = [];
    if (filter === "active") where.push("l.returned_at is null");
    if (filter === "overdue") {
      params.push(ctx.now());
      where.push(`l.returned_at is null and l.due_at < $${params.length}`);
    }
    if (filter === "returned") where.push("l.returned_at is not null");
    if (patronId) {
      params.push(patronId);
      where.push(`l.patron_id = $${params.length}`);
    }
    if (q?.trim()) {
      params.push(`%${q.trim()}%`);
      where.push(
        `(b.title ilike $${params.length} or p.name ilike $${params.length} or p.card_no ilike $${params.length} or l.copy_id ilike $${params.length})`,
      );
    }
    const order = filter === "returned" || filter === "all" ? "l.loaned_at desc" : "l.due_at asc";
    const rows = await loans(db, where.length ? `where ${where.join(" and ")}` : "", params, order);
    return filter === "returned" || filter === "all" ? rows.slice(0, 200) : rows;
  }

  async function listReservations(
    filter: ReservationFilter = "active",
    patronId?: string,
  ): Promise<Reservation[]> {
    await maintenance();
    const statuses: Record<ReservationFilter, string[]> = {
      active: ["waiting", "ready"],
      waiting: ["waiting"],
      ready: ["ready"],
      closed: ["fulfilled", "cancelled", "expired"],
      all: ["waiting", "ready", "fulfilled", "cancelled", "expired"],
    };
    const params: unknown[] = [statuses[filter]];
    let where = "where r.status = any($1::text[])";
    if (patronId) {
      params.push(patronId);
      where += ` and r.patron_id = $2`;
    }
    return reservations(db, where, params);
  }

  return {
    maintenance,
    checkout,
    checkin,
    renew,
    reserve,
    cancelReservation,
    listLoans,
    listReservations,
  };
}
