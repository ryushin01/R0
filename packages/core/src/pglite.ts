// PGlite 연결. 로컬 개발·테스트(Node)와 브라우저 데모가 함께 쓴다.
import { PGlite, type PGliteInterface } from "@electric-sql/pglite";

import { createTokenIssuer } from "./auth.ts";
import type { Hooks } from "./context.ts";
import type { Db } from "./db.ts";
import { createLibrary } from "./library.ts";
import { migrate } from "./migrations.ts";
import { createRouter } from "./router.ts";
import { seed } from "./seed.ts";

export function pgliteDb(pg: PGliteInterface): Db {
  return {
    query: (sql, params) => pg.query(sql, params),
    exec: (sql) => pg.exec(sql),
    transaction: (fn) =>
      pg.transaction((tx) => fn({ query: (sql, params) => tx.query(sql, params) })),
  };
}

export async function createTestLibrary(
  options: { now?: Date; hooks?: Hooks; seed?: boolean } = {},
) {
  const clock = { now: options.now ?? new Date("2026-11-20T03:00:00Z") };
  const pg = new PGlite();
  const db = pgliteDb(pg);
  await migrate(db);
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
