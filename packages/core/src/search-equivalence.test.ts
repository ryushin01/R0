// 검색·통계 질의를 빠르게 고쳐도 결과(정렬·필터·초성 검색·패싯·대출 수)가 바뀌지 않는지 확인한다.
// 스냅숏은 질의를 고치기 전(1.3.3) 코드로 만든 것이다. 시드가 바뀌면 스냅숏도 다시 만든다(-u).
import type { SearchInput } from "@r0/domain";
import { describe, expect, it } from "vitest";
import * as z from "zod/mini";

import { countRow, many } from "./db.ts";
import { createTestLibrary } from "./pglite.ts";

const CASES: [string, SearchInput][] = [
  ["둘러보기(관련도 = 인기순)", {}],
  ["인기순 2쪽", { sort: "popular", page: 2 }],
  ["검색어", { q: "한강" }],
  ["검색어 인기순", { q: "한강", sort: "popular" }],
  ["띄어쓰기 무시", { q: "채식 주의자" }],
  ["초성", { q: "ㅊㅅ" }],
  ["ISBN 붙임표", { q: "978-89-364-3359-8" }],
  ["분야 + 대출 가능", { category: "추리소설", available: true }],
  ["분야 + 검색어", { q: "소설", category: "판타지소설" }],
  ["KDC 여러 개 + 연도", { kdc: ["800", "900"], yearFrom: 1990, yearTo: 2015, sort: "newest" }],
  ["오래된 순", { sort: "oldest", size: 50 }],
  ["제목순 음반", { kind: "music", sort: "title" }],
  ["없는 검색어", { q: "없는검색어없는검색어" }],
  ["특수문자", { q: "100%_\\" }],
];

describe("검색 결과 동일성", () => {
  it.each(CASES)("%s", async (_name, input) => {
    const { lib } = await createTestLibrary();
    const result = await lib.books.search(input);
    expect({
      total: result.total,
      items: result.items.map(
        (b) =>
          `${b.id} 대출${b.loanCount} 복본${b.totalCopies} 가능${b.availableCopies} 예약${b.waitingReservations}`,
      ),
      facets: result.facets,
    }).toMatchSnapshot();
  });

  it("목록의 대출 수는 책마다 센 누적 대출 수와 같다", async () => {
    const { lib, db } = await createTestLibrary();
    const reference = new Map(
      (
        await many(
          db,
          z.object({ id: z.string(), n: countRow.shape.n }),
          `select b.id, (select count(*) from loans l join copies c on c.id = l.copy_id
             where c.book_id = b.id) as n from books b`,
        )
      ).map((r) => [r.id, r.n]),
    );
    const { items } = await lib.books.search({ size: 100, sort: "popular" });
    const stats = await lib.stats();
    for (const b of [...items, ...stats.popular]) expect(b.loanCount).toBe(reference.get(b.id));
    expect(stats.popular.map((b) => b.id)).toEqual(items.slice(0, 8).map((b) => b.id));
  });
});

describe("통계 결과 동일성", () => {
  it("대시보드 통계", async () => {
    const { lib } = await createTestLibrary();
    const stats = await lib.stats();
    expect({
      ...stats,
      popular: stats.popular.map((b) => `${b.id} 대출${b.loanCount}`),
    }).toMatchSnapshot();
  });
});
