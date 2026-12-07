// 대시보드 통계: 합계, 최근 14일 대출, 분류별 장서·대출, 인기 도서.
import { KDC_CODES, type Stats, statsSchema } from "@r0/domain";
import * as z from "zod/mini";

import { SUMMARY_COLUMNS, SUMMARY_FROM } from "./books.ts";
import type { Ctx } from "./context.ts";
import { countRow, many } from "./db.ts";

export function createStats(ctx: Ctx) {
  const { db } = ctx;

  async function stats(): Promise<Stats> {
    const now = ctx.now();
    // 합계 일곱 개를 질의 한 번(하위 질의 묶음)으로 받습니다.
    const { rows: totals } = await db.query(
      `select
        (select count(*) from books) as books,
        (select count(*) from copies where status <> 'lost') as copies,
        (select count(*) from patrons where role = 'patron') as patrons,
        (select count(*) from loans where returned_at is null) as "activeLoans",
        (select count(*) from loans where returned_at is null and due_at < $1) as "overdueLoans",
        (select count(*) from reservations where status = 'waiting') as "waitingReservations",
        (select count(*) from reservations where status = 'ready') as "readyReservations"`,
      [now],
    );
    // 오늘을 포함한 14일의 첫날
    const since = new Date(now.getTime() - 13 * 86_400_000);
    const daily = await many(
      db,
      z.object({ date: z.string(), count: countRow.shape.n }),
      // 대출 시각을 한국 날짜로 바꿔 날짜별로 셉니다.
      `select to_char(loaned_at at time zone 'Asia/Seoul', 'YYYY-MM-DD') as date, count(*) as count
       from loans where loaned_at >= $1 group by date order by date`,
      [new Date(since.toISOString().slice(0, 10))],
    );
    // 대출이 없는 날도 0으로 채워 14칸을 꼭 맞춥니다.
    const counts = new Map(daily.map((r) => [r.date, r.count]));
    const loansByDay = Array.from({ length: 14 }, (_, i) => {
      const day = new Date(since.getTime() + i * 86_400_000 + 9 * 3_600_000)
        .toISOString()
        .slice(0, 10);
      return { date: day, count: counts.get(day) ?? 0 };
    });
    const byKdcRows = await many(
      db,
      z.object({ kdc: z.string(), books: countRow.shape.n, loans: countRow.shape.n }),
      `select b.kdc, count(distinct b.id) as books, count(l.id) as loans
       from books b left join copies c on c.book_id = b.id left join loans l on l.copy_id = c.id
       group by b.kdc`,
    );
    // 책이 없는 분류도 0으로 넣어 열 개를 모두 보입니다.
    const byKdc = KDC_CODES.map((kdc) => {
      const row = byKdcRows.find((r) => r.kdc === kdc);
      return { kdc, books: row?.books ?? 0, loans: row?.loans ?? 0 };
    });
    const { rows: popular } = await db.query(
      // 목록과 같은 요약 열·조인을 재사용해 누적 대출이 많은 8권
      `select ${SUMMARY_COLUMNS} from ${SUMMARY_FROM} order by "loanCount" desc, b.title limit 8`,
    );
    return statsSchema.parse({ totals: totals[0], loansByDay, byKdc, popular });
  }

  return { stats };
}
