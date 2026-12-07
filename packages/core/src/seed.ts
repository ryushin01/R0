// 개발·데모·오프라인 대체용 시드. 스냅숏 도서로 장서를 만들고, '지금'을 기준으로 대출·예약·대화를 채운다.
// 이용자 이름·이메일은 모두 가상이다. 같은 시각이면 언제나 같은 결과가 나오도록 고정된 난수를 쓴다.
import {
  addDays,
  at,
  callNumber,
  demoNotices,
  dueDate,
  kdcClass,
  RECENT_ARRIVAL_COUNT,
  RULES,
} from "@r0/domain";
import { EXPANSION_START, holdingBooks } from "@r0/domain/snapshot";

import { hashPassword } from "./auth.ts";
import { titleInitials } from "./books.ts";
import type { Db, Queryable } from "./db.ts";
import { DEMO_ACCOUNTS } from "./people.ts";

// mulberry32: 씨앗(seed)이 같으면 늘 같은 순서의 0~1 난수를 내는 작은 의사 난수 생성기. Math.random과 달리 결과를 되풀이할 수 있어 테스트·시각 회귀가 흔들리지 않습니다.
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PATRON_NAMES = [
  "이하늘",
  "김도윤",
  "박서아",
  "최민준",
  "정하윤",
  "강지호",
  "조예린",
  "윤시우",
  "장나은",
  "임준서",
  "한소율",
  "오태윤",
  "서지안",
  "신유나",
  "권하람",
  "황도현",
  "안채원",
  "송민재",
  "전다인",
  "홍은호",
  "문가온",
  "양서진",
  "배주원",
  "백아린",
];

const LIBRARIANS = [
  { name: DEMO_ACCOUNTS.librarian.name, email: DEMO_ACCOUNTS.librarian.email },
  { name: "한결 사서", email: "hangyeol@r0.example" },
];

const DAY = 86_400_000;

export interface SeedOptions {
  /** 시드 기준 시각(기본: 지금) */
  now?: Date;
  /** 비밀번호 해시 반복 횟수. 브라우저 데모는 첫 화면을 빨리 띄우려고 낮춘다. */
  hashIterations?: number;
}

/** SQL 문을 모았다가 한 번에 실행하는 가짜 연결. 값은 SQL 리터럴로 안전하게 바꿔 넣는다. */
function collector() {
  const statements: string[] = [];
  return {
    statements,
    async query(sql: string, params: unknown[] = []) {
      statements.push(sql.replace(/\$(\d+)/g, (_, n: string) => literal(params[Number(n) - 1])));
      return { rows: [] };
    },
  };
}

// 값을 SQL 글자로 바꿉니다. 작은따옴표는 두 번 써서('') 글이 SQL로 끊기지 않게 합니다.
export function literal(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new RangeError("유한한 숫자만 넣을 수 있습니다.");
    return String(value);
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  if (value instanceof Date) return `'${value.toISOString()}'::timestamptz`;
  if (typeof value === "string") return `'${value.replace(/'/g, "''")}'`;
  throw new TypeError("시드 값으로 쓸 수 없는 형식입니다.");
}

// 책이 하나라도 있으면 시드를 이미 넣은 것으로 봅니다.
export async function isSeeded(db: Queryable): Promise<boolean> {
  const { rows } = await db.query("select exists (select 1 from books) as seeded");
  const row = rows[0];
  // DB 행은 unknown이라 모양을 하나씩 확인한 뒤 읽습니다.
  return Boolean(row && typeof row === "object" && "seeded" in row && row.seeded);
}

export async function seed(db: Db, options: SeedOptions = {}): Promise<void> {
  const now = options.now ?? new Date();
  const rand = mulberry32(2027);
  // 배열에서 난수로 하나 고르기
  const pick = <T>(items: readonly T[]): T => at(items, Math.floor(rand() * items.length));
  const iterations = options.hashIterations ?? 120_000;
  const patronHash = await hashPassword(DEMO_ACCOUNTS.patron.pin, iterations);
  const librarianHash = await hashPassword(DEMO_ACCOUNTS.librarian.password, iterations);

  const tx = collector();
  // 블록({ })으로 묶어 시드용 지역 변수들이 바깥에 새지 않게 합니다.
  {
    // 이용자·사서
    const patrons = PATRON_NAMES.map((name, i) => ({
      id: `patron-${String(i + 1).padStart(2, "0")}`,
      cardNo: `2026${String(i + 1).padStart(4, "0")}`,
      name,
      email: `reader${i + 1}@r0.example`,
      createdAt: new Date(now.getTime() - (400 - i * 9) * DAY),
    }));
    for (const p of patrons) {
      await tx.query(
        `insert into patrons (id, card_no, name, email, role, password_hash, created_at)
         values ($1, $2, $3, $4, 'patron', $5, $6)`,
        [p.id, p.cardNo, p.name, p.email, patronHash, p.createdAt],
      );
    }
    for (const [i, l] of LIBRARIANS.entries()) {
      await tx.query(
        `insert into patrons (id, card_no, name, email, role, password_hash, created_at)
         values ($1, $2, $3, $4, 'librarian', $5, $6)`,
        [
          `librarian-${i + 1}`,
          `9000000${i + 1}`,
          l.name,
          l.email,
          librarianHash,
          new Date(now.getTime() - 900 * DAY),
        ],
      );
    }

    // 장서와 복본. 오래 들인 책부터 차례로, 마지막 6권은 최근 2주 안에 들인 신착 도서.
    // Open Library 장서(앞쪽)의 복본·대출은 예전 시드와 같게 유지하려고, 뒤에 붙인 YES24 도서·음반은
    // 따로 난수를 쓰고 `extraCopies`에 모았다가 맨 끝에서 대출 몇 건만 더한다.
    // 장서 확대(1.2.0) 자료는 다시 따로 난수를 써서, 앞쪽 장서의 복본·대출이 예전 시드와 같게 남는다.
    const copies: { id: string; bookId: string; title: string }[] = [];
    const extraCopies: { id: string; bookId: string; title: string }[] = [];
    const expansionCopies: { id: string; bookId: string; title: string }[] = [];
    const randExtra = mulberry32(20261122);
    const randMore = mulberry32(20261127);
    const baseCount = holdingBooks.findIndex((h) => h.source !== "openlibrary");
    let copyNo = 0;
    for (const [i, b] of holdingBooks.entries()) {
      const isExtra = i >= baseCount;
      const isExpansion = i >= EXPANSION_START;
      const recent = i >= holdingBooks.length - RECENT_ARRIVAL_COUNT;
      const addedAt = recent
        ? new Date(now.getTime() - (holdingBooks.length - i) * 2 * DAY)
        : new Date(now.getTime() - (700 - i * 5) * DAY);
      await tx.query(
        `insert into books (id, isbn13, title, author, publisher, pub_year, pages, kdc, category, initials,
           cover_url, cover_credit, source, source_url, added_at, kind)
         values ($1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $12, $13, $14, $10, $11, $15)`,
        [
          b.isbn13,
          b.title,
          b.author,
          b.publisher,
          b.pubYear,
          b.pages,
          b.kdc,
          b.category,
          titleInitials(b.title),
          b.sourceUrl,
          addedAt,
          b.coverUrl,
          b.coverCredit,
          b.source,
          b.kind,
        ],
      );
      const count =
        // 앞의 12권은 복본 3권, 나머지는 35% 확률로 2권
        i < 12 ? 3 : (isExpansion ? randMore() : isExtra ? randExtra() : rand()) < 0.35 ? 2 : 1;
      const base = callNumber(b.kdc, b.category, b.author, b.title);
      for (let c = 0; c < count; c += 1) {
        copyNo += 1;
        const id = `R0-${String(copyNo).padStart(6, "0")}`;
        await tx.query(
          `insert into copies (id, book_id, call_number, location, status, acquired_at)
           values ($1, $2, $3, $4, 'available', $5)`,
          [id, b.isbn13, c > 0 ? `${base} c.${c + 1}` : base, kdcClass(b.kdc).room, addedAt],
        );
        (isExpansion ? expansionCopies : isExtra ? extraCopies : copies).push({
          id,
          bookId: b.isbn13,
          title: b.title,
        });
      }
      if (recent) {
        await tx.query(
          `insert into feed (id, kind, title, body, book_id, published_at) values ($1, 'new_arrival', $2, $3, $1, $4)`,
          [
            b.isbn13,
            `새로 들어온 책 · ${b.title}`,
            `${b.author} · ${b.publisher} · ${b.pubYear}`,
            addedAt,
          ],
        );
      }
    }
    // 시드에서 직접 매긴 등록번호 다음부터 nextval이 이어지게 맞춥니다.
    await tx.query(`select setval('copy_no_seq', ${copyNo})`);

    // 지난 대출 기록(반납 완료): 40~130일 전에 빌려 3~14일 뒤 반납
    let loanNo = 0;
    const loanId = () => `loan-${String(++loanNo).padStart(5, "0")}`;
    for (let i = 0; i < 260; i += 1) {
      // 앞쪽(인기) 도서가 더 자주 나오도록 치우친 선택
      const copy = at(copies, Math.floor(rand() ** 1.8 * copies.length));
      const patron = pick(patrons);
      const loanedAt = new Date(now.getTime() - (40 + rand() * 90) * DAY);
      const returnedAt = new Date(loanedAt.getTime() + (3 + rand() * 11) * DAY);
      await tx.query(
        `insert into loans (id, copy_id, patron_id, loaned_at, due_at, returned_at, renew_count)
         values ($1, $2, $3, $4, $5, $6, 0)`,
        [loanId(), copy.id, patron.id, loanedAt, dueDate(loanedAt), returnedAt],
      );
    }

    // 지금 빌려 간 책: 데모 이용자(이하늘)는 3권(곧 반납 1, 넉넉 1, 연장 1)
    const active = new Map<string, number>();
    const borrower = new Map<string, Set<string>>();
    const onLoan = new Set<string>();
    async function lend(copyId: string, patronId: string, daysAgo: number, renewed = false) {
      const loanedAt = new Date(now.getTime() - daysAgo * DAY);
      const due = renewed ? addDays(dueDate(loanedAt), RULES.renewDays) : dueDate(loanedAt);
      await tx.query(
        `insert into loans (id, copy_id, patron_id, loaned_at, due_at, renew_count) values ($1, $2, $3, $4, $5, $6)`,
        [loanId(), copyId, patronId, loanedAt, due, renewed ? 1 : 0],
      );
      await tx.query("update copies set status = 'on_loan' where id = $1", [copyId]);
      onLoan.add(copyId);
      active.set(patronId, (active.get(patronId) ?? 0) + 1);
      const bookId = copies.find((c) => c.id === copyId)?.bookId ?? "";
      borrower.set(bookId, (borrower.get(bookId) ?? new Set<string>()).add(patronId));
    }
    const demo = at(patrons, 0);
    await lend(at(copies, 0).id, demo.id, 12);
    await lend(at(copies, 5).id, demo.id, 3);
    await lend(at(copies, 9).id, demo.id, 18, true);

    const others = patrons.slice(1);
    for (let i = 0; i < 40; i += 1) {
      const copy = at(copies, Math.floor(rand() ** 1.5 * copies.length));
      if (onLoan.has(copy.id)) continue;
      const patron = pick(others);
      if ((active.get(patron.id) ?? 0) >= 4) continue;
      // 대부분 기한 안, 일부(대출 15~24일 전)는 연체
      const daysAgo = rand() < 0.18 ? 15 + rand() * 9 : rand() * 13;
      await lend(copy.id, patron.id, daysAgo);
    }

    // 예약: 복본이 모두 대출 중인 책에 대기 예약 1~2건
    const byBook = new Map<string, { id: string; title: string }[]>();
    for (const c of copies) byBook.set(c.bookId, [...(byBook.get(c.bookId) ?? []), c]);
    const reservationCount = new Map<string, number>();
    let resNo = 0;
    const resId = () => `res-${String(++resNo).padStart(4, "0")}`;
    const reserved = new Set<string>();
    let waitingIndex = 0;
    for (const [bookId, list] of byBook) {
      if (!list.every((c) => onLoan.has(c.id))) continue;
      const wanted = 1 + Math.floor(rand() * 2);
      for (let k = 0; k < wanted; k += 1) {
        // 데모 이용자는 첫 번째 대기 예약 하나를 갖는다.
        const patron = waitingIndex === 0 ? demo : pick(others);
        waitingIndex += 1;
        if (borrower.get(bookId)?.has(patron.id)) continue;
        if ((reservationCount.get(patron.id) ?? 0) >= RULES.maxReservations - 1) continue;
        const createdAt = new Date(now.getTime() - (6 - k) * DAY - rand() * DAY);
        if (reserved.has(`${bookId}:${patron.id}`)) continue;
        reserved.add(`${bookId}:${patron.id}`);
        await tx.query(
          `insert into reservations (id, book_id, patron_id, status, created_at) values ($1, $2, $3, 'waiting', $4)`,
          [resId(), bookId, patron.id, createdAt],
        );
        reservationCount.set(patron.id, (reservationCount.get(patron.id) ?? 0) + 1);
      }
    }

    // 데모 이용자의 '찾아가세요' 예약 1건(보관 중)
    const readyCopy = copies.find(
      (c, i) => i > 20 && !onLoan.has(c.id) && byBook.get(c.bookId)?.length === 1,
    );
    if (readyCopy) {
      await tx.query(
        `insert into reservations (id, book_id, patron_id, status, copy_id, created_at, ready_until)
         values ($1, $2, $3, 'ready', $4, $5, $6)`,
        [
          resId(),
          readyCopy.bookId,
          demo.id,
          readyCopy.id,
          new Date(now.getTime() - 9 * DAY),
          addDays(now, 2),
        ],
      );
      await tx.query("update copies set status = 'held' where id = $1", [readyCopy.id]);
    }

    // 수리·분실 복본
    const shelf = copies.filter((c) => !onLoan.has(c.id) && c.id !== readyCopy?.id);
    for (const [i, c] of shelf.slice(-3).entries()) {
      await tx.query("update copies set status = $2 where id = $1", [
        c.id,
        i === 0 ? "lost" : "repair",
      ]);
    }

    // 뒤에 붙인 YES24 도서·음반에도 지금 빌려 간 건을 몇 건 더한다(연체 없음, 한 이용자 4권까지).
    copies.push(...extraCopies);
    for (let k = 0; k < extraCopies.length && k < 40; k += 5) {
      const copy = at(extraCopies, k);
      const patron = at(others, Math.floor(randExtra() * others.length));
      if ((active.get(patron.id) ?? 0) >= 4) continue;
      await lend(copy.id, patron.id, 1 + randExtra() * 11);
    }

    // 장서 확대 자료: 지난 대출(반납 완료) 기록과 지금 빌려 간 건을 조금 더한다(인기순·추천이 고르게 나오도록).
    for (let i = 0; i < 160 && expansionCopies.length > 0; i += 1) {
      const copy = at(expansionCopies, Math.floor(randMore() ** 1.4 * expansionCopies.length));
      const patron = at(patrons, Math.floor(randMore() * patrons.length));
      const loanedAt = new Date(now.getTime() - (30 + randMore() * 120) * DAY);
      const returnedAt = new Date(loanedAt.getTime() + (3 + randMore() * 11) * DAY);
      await tx.query(
        `insert into loans (id, copy_id, patron_id, loaned_at, due_at, returned_at, renew_count)
         values ($1, $2, $3, $4, $5, $6, 0)`,
        [loanId(), copy.id, patron.id, loanedAt, dueDate(loanedAt), returnedAt],
      );
    }
    copies.push(...expansionCopies);
    for (let k = 3; k < expansionCopies.length; k += 9) {
      const copy = at(expansionCopies, k);
      if (onLoan.has(copy.id)) continue;
      const patron = at(others, Math.floor(randMore() * others.length));
      if ((active.get(patron.id) ?? 0) >= 4) continue;
      await lend(copy.id, patron.id, 1 + randMore() * 11);
    }

    // 정지 중인 이용자 1명
    await tx.query("update patrons set status = 'suspended', suspended_until = $2 where id = $1", [
      at(patrons, patrons.length - 1).id,
      addDays(now, 4),
    ]);

    // 소식
    const notices = demoNotices;
    for (const [i, n] of notices.entries()) {
      await tx.query(
        `insert into feed (id, kind, title, body, book_id, published_at) values ($1, $2, $3, $4, null, $5)`,
        [
          `notice-${i + 1}`,
          n.kind,
          n.title,
          n.body,
          new Date(now.getTime() - n.daysAgo * DAY - 3 * 3_600_000),
        ],
      );
    }

    // 대화(DM)
    const librarian = at(LIBRARIANS, 0).name;
    const threads: {
      patron: (typeof patrons)[number];
      lines: ["patron" | "librarian", string, number][];
    }[] = [
      {
        patron: demo,
        lines: [
          ["patron", "안녕하세요. 예약한 책이 도착하면 알림을 받을 수 있나요?", 50],
          [
            "librarian",
            "네, 책이 돌아오면 앱 알림과 메일로 알려 드려요. 보관 기간은 3일입니다.",
            48,
          ],
          ["patron", "감사합니다. 낭독회 신청도 가능할까요?", 2],
        ],
      },
      {
        patron: at(patrons, 3),
        lines: [
          ["patron", "반납 예정일을 하루 넘겼는데 오늘 반납해도 될까요?", 30],
          [
            "librarian",
            "오늘 반납하시면 하루만 대출이 정지됩니다. 무인 반납함도 이용하실 수 있어요.",
            29,
          ],
        ],
      },
      {
        patron: at(patrons, 6),
        lines: [["patron", "희망 도서 신청은 어디서 하나요?", 5]],
      },
    ];
    let msgNo = 0;
    for (const t of threads) {
      for (const [sender, body, hoursAgo] of t.lines) {
        const createdAt = new Date(now.getTime() - hoursAgo * 3_600_000);
        const read = hoursAgo > 3 ? createdAt : null;
        await tx.query(
          `insert into messages (id, patron_id, sender, sender_name, body, image_url, created_at, read_at)
           values ($1, $2, $3, $4, $5, null, $6, $7)`,
          [
            `msg-${String(++msgNo).padStart(4, "0")}`,
            t.patron.id,
            sender,
            sender === "patron" ? t.patron.name : librarian,
            body,
            createdAt,
            read,
          ],
        );
      }
    }
  }
  // 한 번에 실행한다(브라우저 데모의 PGlite 워커와 오가는 횟수를 줄여 첫 화면을 빨리 띄운다).
  // 끝에 검색·통계가 읽는 표의 통계를 모은다. PGlite는 자동 통계 수집(autovacuum)이 돌지 않아 빈 통계로
  // 질의 계획을 세우면 대출 가능 필터(exists)가 책마다 복본 표를 훑는 계획을 고른다.
  await db.exec(
    `begin;\n${tx.statements.join(";\n")};\ncommit;\nanalyze books, copies, loans, reservations;`,
  );
}
