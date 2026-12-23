// 대출·반납·연장·예약. 규칙은 @r0/domain의 RULES를 따른다.
import {
  addDays,
  checkinSchema,
  checkoutSchema,
  dueDate,
  type Loan,
  loanSchema,
  overdueDays,
  renewBlockReason,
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

// 연체 일수는 DB가 아니라 지금 시각으로 계산해 붙이므로, DB 행 스키마에서는 그 칸을 뺍니다(z.omit).
const loanRowSchema = z.omit(loanSchema, { overdueDays: true });

// 대출 목록 질의. reserved는 이 책을 기다리는 예약이 있는지(있으면 연장 불가)입니다.
const LOAN_SELECT = `select l.id, l.copy_id as "copyId", c.book_id as "bookId", b.title, b.author,
    l.patron_id as "patronId", p.name as "patronName", p.card_no as "cardNo",
    l.loaned_at as "loanedAt", l.due_at as "dueAt", l.returned_at as "returnedAt",
    l.renew_count as "renewCount",
    exists (select 1 from reservations r where r.book_id = c.book_id and r.status = 'waiting') as reserved
  from loans l
  join copies c on c.id = l.copy_id
  join books b on b.id = c.book_id
  join patrons p on p.id = l.patron_id`;

// 예약 목록 질의. 대기 순번(position) = 같은 책의 대기 예약 중 나보다 먼저(또는 같은 때) 건 예약 수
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

  // 대출 목록을 읽고 연체 일수를 붙입니다. tx를 받아 트랜잭션 안에서도 밖에서도 씁니다.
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
        // 반납했으면 반납일, 아니면 지금 기준으로 연체를 셉니다.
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
      // update … returning: 만료로 바꾸는 동시에 바뀐 행을 돌려받아, 그 책들을 다음 사람에게 넘깁니다.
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

  // 반납되거나 보관이 풀린 복본의 다음 행선지를 정합니다. 돌려주는 값은 보관하게 된 예약 id(없으면 null)
  /** 돌아온 책: 기다리는 예약이 있으면 보관(held)하고 알림, 없으면 서가로 */
  async function releaseCopy(tx: Queryable, copyId: string, bookId: string, now: Date) {
    // 가장 먼저 건 대기 예약 하나
    const next = await one(
      tx,
      z.object({
        id: z.string(),
        patronId: z.string(),
        patronName: z.string(),
        email: z.string(),
        title: z.string(),
      }),
      `select r.id, r.patron_id as "patronId", p.name as "patronName", p.email, b.title from reservations r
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
    // 알림(메일 등)은 기다리지 않습니다(void). 알림이 늦거나 실패해도 반납 처리는 끝납니다.
    void ctx.hooks.onReservationReady?.({
      patronId: next.patronId,
      patronName: next.patronName,
      email: next.email,
      title: next.title,
      readyUntil,
    });
    return next.id;
  }

  // 대출할 수 있는 이용자인지 확인합니다(없으면 404, 정지 중이면 403과 정지 기한).
  async function activePatron(tx: Queryable, where: string, value: string) {
    const patron = await one(
      tx,
      patronRowSchema,
      // where에는 이 파일 안에서 정한 열 이름만 넣고, 값은 $1로 넘깁니다.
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

  // 대출: 이용자 확인 → 권수 한도 → 연체 확인 → 복본 상태 확인 → 대출 기록과 복본 상태를 한 트랜잭션으로 바꿉니다.
  async function checkout(input: unknown): Promise<Loan> {
    const { cardNo, copyId } = parseInput(checkoutSchema, input);
    // 먼저 지난 보관·정지를 정리해, 기한이 지난 보관 책도 바로 빌릴 수 있게 합니다.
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
      // 예약 보관 중인 책은 그 예약자만 빌릴 수 있고, 빌리면 예약은 "대출 완료"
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
        // 같은 책을 예약해 둔 이용자가 서가의 다른 복본을 빌리면 그 예약을 마칩니다.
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
    // 트랜잭션이 끝난 뒤 화면에 줄 모양(책·이용자 이름 포함)으로 다시 읽습니다. [loan]은 배열의 첫 값만 꺼내는 구조 분해입니다.
    const [loan] = await loans(db, "where l.id = $1", [loanId]);
    if (!loan) throw new DomainError("unavailable", "대출 기록을 읽지 못했습니다.");
    return loan;
  }

  // 반납: 대출을 닫고, 연체였으면 대출 정지, 기다리는 예약이 있으면 그 사람에게 보관합니다.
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
      // 늦은 일수만큼 정지 기한을 정합니다.
      const late = overdueDays(open.dueAt, now);
      const until = suspensionUntil(now, late);
      if (until) {
        // 이미 더 긴 정지가 걸려 있으면 그대로 둡니다(greatest: 둘 중 늦은 날).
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

  // 연장: 이용자는 자기 대출만, 사서는 누구 것이든 연장할 수 있습니다. 거절 까닭은 화면과 같은 renewBlockReason
  async function renew(actor: Actor, loanId: string): Promise<Loan> {
    await db.transaction(async (tx) => {
      const [loan] = await loans(tx, "where l.id = $1", [loanId]);
      // 남의 대출이면 "없음"으로 답해 다른 사람의 대출이 있는지조차 알리지 않습니다.
      if (!loan || (actor.role === "patron" && loan.patronId !== actor.id)) {
        throw new DomainError("not_found", "연장할 대출을 찾지 못했습니다.");
      }
      const blocked = renewBlockReason(loan);
      if (blocked) throw new DomainError("conflict", blocked);
      await tx.query("update loans set due_at = $2, renew_count = renew_count + 1 where id = $1", [
        loanId,
        addDays(new Date(loan.dueAt), RULES.renewDays),
      ]);
    });
    const [loan] = await loans(db, "where l.id = $1", [loanId]);
    if (!loan) throw new DomainError("unavailable", "대출 기록을 읽지 못했습니다.");
    return loan;
  }

  // 예약: 빌릴 수 있는 책이 서가에 없을 때만, 한 사람 예약 수 한도 안에서
  async function reserve(actor: Actor, input: unknown): Promise<Reservation> {
    const { bookId } = parseInput(reserveSchema, input);
    await maintenance();
    const now = ctx.now();
    const id = await db.transaction(async (tx) => {
      await activePatron(tx, "id", actor.id);
      const book = await one(
        tx,
        z.object({ total: countRow.shape.n, available: countRow.shape.n }),
        // 분실을 뺀 전체 복본 수와 지금 빌릴 수 있는 복본 수를 한 번에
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

  // 예약 취소. 보관 중이던 예약이면 그 복본을 다음 사람(또는 서가)에게 넘깁니다.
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
    // 조건을 배열에 모으고 자리표시자 번호($1, $2…)를 넣은 순서대로 매깁니다.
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
    // 반납 기록·전체는 최근 200건까지만
    return filter === "returned" || filter === "all" ? rows.slice(0, 200) : rows;
  }

  async function listReservations(
    filter: ReservationFilter = "active",
    patronId?: string,
  ): Promise<Reservation[]> {
    await maintenance();
    // 화면의 탭 이름 → 예약 상태 목록
    const statuses: Record<ReservationFilter, string[]> = {
      active: ["waiting", "ready"],
      waiting: ["waiting"],
      ready: ["ready"],
      closed: ["fulfilled", "cancelled", "expired"],
      all: ["waiting", "ready", "fulfilled", "cancelled", "expired"],
    };
    const params: unknown[] = [statuses[filter]];
    // = any($1::text[]): 배열 하나를 넘겨 "이 중 하나"를 찾습니다(상태 수만큼 자리표시자를 만들지 않아도 됨).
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
