// 성능 회귀 검사: 검색·통계가 보내는 질의의 실행 계획에서 대출·복본·예약 표를 책마다 다시 훑는 곳이 없어야
// 한다. 1.3.3까지 누적 대출 수를 책마다 세느라 대출 표(489행)를 467번 훑었다(약 23만 행).
// 한 페이지짜리 작은 표(예약 14행)는 계획기가 색인 대신 순차 탐색을 고르는 것이 맞으므로, 반복 순차 탐색으로
// 읽은 행 수의 합(루프 × (남은 행 + 거른 행))이 한도를 넘을 때만 잡는다.
import type { SearchInput } from "@r0/domain";
import { describe, expect, it } from "vitest";
import * as z from "zod/mini";

import { createTokenIssuer } from "./auth.ts";
import type { Db } from "./db.ts";
import { createLibrary } from "./library.ts";
import { createTestLibrary, pgliteDb } from "./pglite.ts";

const WATCHED = new Set(["loans", "copies", "reservations"]);
/** 반복 순차 탐색으로 읽어도 되는 행 수의 한도(가장 큰 감시 표 648행의 약 세 배) */
const MAX_REPEATED_ROWS = 2_000;

const planNode = z.looseObject({
  "Node Type": z.string(),
  "Relation Name": z.optional(z.string()),
  "Actual Loops": z.optional(z.number()),
  "Actual Rows": z.optional(z.number()),
  "Rows Removed by Filter": z.optional(z.number()),
  get Plans() {
    return z.optional(z.array(planNode));
  },
});
type PlanNode = z.infer<typeof planNode>;
const explainRows = z.array(z.object({ "QUERY PLAN": z.array(z.object({ Plan: planNode })) }));

/** 계획 나무에서 감시하는 표를 되풀이해 순차 탐색하며 한도보다 많이 읽는 노드 */
function repeatedScans(node: PlanNode): string[] {
  const loops = node["Actual Loops"] ?? 0;
  // EXPLAIN의 행 수는 루프 하나당 평균이다.
  const read = loops * ((node["Actual Rows"] ?? 0) + (node["Rows Removed by Filter"] ?? 0));
  const own =
    node["Node Type"] === "Seq Scan" &&
    node["Relation Name"] !== undefined &&
    WATCHED.has(node["Relation Name"]) &&
    loops > 1 &&
    read > MAX_REPEATED_ROWS
      ? [`${node["Relation Name"]} 순차 탐색 ${loops}번(${Math.round(read)}행)`]
      : [];
  return [...own, ...(node.Plans ?? []).flatMap(repeatedScans)];
}

/** 라이브러리가 보내는 읽기 질의를 모은다. */
async function recordingLibrary() {
  const { pg, clock } = await createTestLibrary();
  const base = pgliteDb(pg);
  const seen: { sql: string; params: unknown[] }[] = [];
  const db: Db = {
    ...base,
    query: (sql, params = []) => {
      if (/^\s*(select|with)\b/i.test(sql)) seen.push({ sql, params });
      return base.query(sql, params);
    },
  };
  const lib = createLibrary({
    db,
    now: () => clock.now,
    tokens: createTokenIssuer("plan-test-secret-plan-test-secret"),
    hooks: {},
    demo: true,
  });
  return { lib, pg, seen };
}

const SEARCHES: SearchInput[] = [
  {},
  { q: "한강" },
  { q: "ㅊㅅ" },
  { category: "추리소설", available: true },
  { kdc: ["800"], yearFrom: 1990, sort: "popular" },
];

describe("질의 계획", () => {
  it("검색·책 상세·통계가 대출·복본·예약 표를 책마다 다시 훑지 않는다", async () => {
    const { lib, pg, seen } = await recordingLibrary();
    for (const input of SEARCHES) await lib.books.search(input);
    await lib.books.getBook("9788936433598");
    await lib.books.related("9788936433598");
    await lib.books.newArrivals();
    await lib.stats();
    expect(seen.length).toBeGreaterThan(10);
    const problems: string[] = [];
    for (const { sql, params } of seen) {
      const { rows } = await pg.query(`explain (analyze, format json) ${sql}`, params);
      const [first] = explainRows.parse(rows);
      const found = first ? repeatedScans(first["QUERY PLAN"][0]?.Plan ?? { "Node Type": "" }) : [];
      if (found.length > 0) problems.push(`${sql.replace(/\s+/g, " ").slice(0, 80)} → ${found}`);
    }
    expect(problems).toEqual([]);
  });
});
