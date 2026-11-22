// DB 고르기: DATABASE_URL이 있고 제한 시간 안에 닿으면 PostgreSQL, 아니면 PGlite(메모리나 파일).
import { PGlite } from "@electric-sql/pglite";
import { type Db, isSeeded, migrate, seed } from "@r0/core";
import { pgliteDb } from "@r0/core/pglite";
import pg from "pg";

import type { Env } from "./env.ts";

export interface DbHandle {
  db: Db;
  kind: "postgres" | "pglite";
  /** PostgreSQL에 닿지 못해 PGlite로 대신했는지 */
  fallback: boolean;
  close(): Promise<void>;
}

function postgresDb(pool: pg.Pool): Db {
  return {
    query: (sql, params) => pool.query(sql, params),
    exec: (sql) => pool.query(sql),
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const result = await fn({ query: (sql, params) => client.query(sql, params) });
        await client.query("commit");
        return result;
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        client.release();
      }
    },
  };
}

export async function openDb(env: Env, log: (msg: string) => void): Promise<DbHandle> {
  let handle: DbHandle | null = null;
  if (env.DATABASE_URL) {
    const pool = new pg.Pool({
      connectionString: env.DATABASE_URL,
      connectionTimeoutMillis: env.DB_TIMEOUT_MS,
      query_timeout: 10_000,
      max: 10,
    });
    try {
      await pool.query("select 1");
      handle = { db: postgresDb(pool), kind: "postgres", fallback: false, close: () => pool.end() };
    } catch (error) {
      log(
        `PostgreSQL에 닿지 않아 PGlite로 대신합니다: ${error instanceof Error ? error.message : String(error)}`,
      );
      await pool.end().catch(() => undefined);
    }
  }
  if (!handle) {
    const lite = new PGlite(env.PGLITE_DATA_DIR);
    handle = {
      db: pgliteDb(lite),
      kind: "pglite",
      fallback: Boolean(env.DATABASE_URL),
      close: () => lite.close(),
    };
  }
  await migrate(handle.db);
  // PGlite(로컬·대체)는 비어 있으면 시드를 넣는다. PostgreSQL은 R0_DEMO일 때만 넣는다(운영 DB에 데모 계정이 생기지 않게).
  if ((handle.kind === "pglite" || env.R0_DEMO) && !(await isSeeded(handle.db))) {
    await seed(handle.db);
    log("시드 데이터를 넣었습니다.");
  }
  return handle;
}
