// PGlite 연결. 로컬 개발·테스트(Node)와 브라우저 데모가 함께 쓴다.
import { PGlite, type PGliteInterface } from "@electric-sql/pglite";

import { createTokenIssuer } from "./auth.ts";
import type { Hooks } from "./context.ts";
import type { Db } from "./db.ts";
import { createLibrary } from "./library.ts";
import { migrate } from "./migrations.ts";
import { createRouter } from "./router.ts";
import { seed } from "./seed.ts";

// PGlite를 core의 Db 인터페이스로 감쌉니다.
export function pgliteDb(pg: PGliteInterface): Db {
  return {
    query: (sql, params) => pg.query(sql, params),
    exec: (sql) => pg.exec(sql),
    transaction: (fn) =>
      pg.transaction((tx) => fn({ query: (sql, params) => tx.query(sql, params) })),
  };
}

// 테스트용 도서관: 메모리 PGlite에 표를 만들고 시드를 넣습니다. 시각은 clock.now를 바꿔 앞으로 돌릴 수 있습니다.
export async function createTestLibrary(
  options: { now?: Date; hooks?: Hooks; seed?: boolean } = {},
) {
  const clock = { now: options.now ?? new Date("2026-11-20T03:00:00Z") };
  const pg = new PGlite();
  const db = pgliteDb(pg);
  await migrate(db);
  // 비밀번호 해시 반복 횟수를 줄여 테스트를 빠르게 합니다(운영 기본값보다 훨씬 적음).
  if (options.seed !== false) await seed(db, { now: clock.now, hashIterations: 1000 });
  const lib = createLibrary({
    db,
    now: () => clock.now,
    tokens: createTokenIssuer("test-secret-test-secret-test-secret"),
    hooks: options.hooks ?? {},
    demo: true,
  });
  return { lib, router: createRouter(lib), db, pg, clock };
}
