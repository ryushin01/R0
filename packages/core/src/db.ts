// DB 연결 추상화. 서버는 pg(Pool)나 PGlite를, 브라우저 데모는 PGlite(IndexedDB)를 넘긴다.
import * as z from "zod/mini";

export interface Queryable {
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[] }>;
}

export interface Db extends Queryable {
  transaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T>;
  exec(sql: string): Promise<unknown>;
}

/** 결과 행을 스키마로 검증해 돌려준다(DB 값도 외부 입력처럼 다룬다). */
export async function many<T>(
  db: Queryable,
  schema: z.ZodMiniType<T>,
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const { rows } = await db.query(sql, params);
  return z.array(schema).parse(rows);
}

export async function one<T>(
  db: Queryable,
  schema: z.ZodMiniType<T>,
  sql: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await many(db, schema, sql, params);
  return rows[0] ?? null;
}

export const countRow = z.object({
  n: z.pipe(
    z.union([z.number(), z.string(), z.bigint()]),
    z.transform((v) => Number(v)),
  ),
});

export function newId(): string {
  return globalThis.crypto.randomUUID();
}
