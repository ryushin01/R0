// [파일 설명] DB 고르기: DATABASE_URL이 있고 제한 시간 안에 닿으면 PostgreSQL, 아니면 PGlite(Wasm으로 도는 PostgreSQL, 메모리나 파일)로 대신합니다.
import { PGlite } from "@electric-sql/pglite";
// core의 업무 로직은 Db 인터페이스만 알아서, PostgreSQL과 PGlite 어느 쪽에서도 같은 코드로 돕니다.
import { type Db, isSeeded, migrate, seed } from "@r0/core";
import { pgliteDb } from "@r0/core/pglite";
import pg from "pg";

import type { Env } from "./env.ts";

export interface DbHandle {
  db: Db;
  kind: "postgres" | "pglite";
  // PostgreSQL에 닿지 못해 PGlite로 대신했는지
  fallback: boolean;
  close(): Promise<void>;
}

// pg 연결 풀을 core의 Db 인터페이스로 감쌉니다.
function postgresDb(pool: pg.Pool): Db {
  return {
    query: (sql, params) => pool.query(sql, params),
    exec: (sql) => pool.query(sql),
    // 트랜잭션: 연결 하나를 빌려 begin~commit 사이에 fn을 실행하고, 오류가 나면 rollback해 모두 되돌립니다.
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
        // 성공·실패와 관계없이 빌린 연결을 풀에 돌려줍니다.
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
      // 한 질의가 10초를 넘으면 끊습니다.
      query_timeout: 10_000,
      max: 10,
    });
    try {
      // 실제로 닿는지 한 번 물어봅니다.
      await pool.query("select 1");
      handle = { db: postgresDb(pool), kind: "postgres", fallback: false, close: () => pool.end() };
    } catch (error) {
      log(
        `PostgreSQL에 닿지 않아 PGlite로 대신합니다: ${error instanceof Error ? error.message : String(error)}`,
      );
      // 실패한 풀을 닫다가 난 오류는 무시합니다.
      await pool.end().catch(() => undefined);
    }
  }
  if (!handle) {
    // 폴더를 주면 파일에 저장(다시 켜도 남음), 없으면 메모리
    const lite = new PGlite(env.PGLITE_DATA_DIR);
    handle = {
      db: pgliteDb(lite),
      kind: "pglite",
      fallback: Boolean(env.DATABASE_URL),
      close: () => lite.close(),
    };
  }
  // 표를 만들거나 새 버전으로 고칩니다(마이그레이션).
  await migrate(handle.db);
  // PGlite(로컬·대체)는 비어 있으면 시드를 넣습니다. PostgreSQL은 R0_DEMO일 때만 넣습니다(운영 DB에 데모 계정이 생기지 않게).
  if ((handle.kind === "pglite" || env.R0_DEMO) && !(await isSeeded(handle.db))) {
    await seed(handle.db);
    log("시드 데이터를 넣었습니다.");
  }
  return handle;
}
