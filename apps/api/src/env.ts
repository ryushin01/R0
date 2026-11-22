// 환경 변수 검증. 값이 없으면 오프라인에서도 도는 기본값(PGlite·스냅숏·로컬 저장)을 쓴다.
import * as z from "zod/mini";

const optional = z.pipe(
  z.optional(z.string()),
  z.transform((v) => (v && v.trim() !== "" ? v.trim() : undefined)),
);

const envSchema = z.object({
  PORT: z._default(z.coerce.number().check(z.int(), z.minimum(1), z.maximum(65535)), 4000),
  HOST: z._default(z.string(), "127.0.0.1"),
  R0_DEMO: z.pipe(
    z.optional(z.string()),
    z.transform((v) => v === "1" || v === "true"),
  ),
  DATABASE_URL: optional,
  PGLITE_DATA_DIR: optional,
  DB_TIMEOUT_MS: z._default(z.coerce.number().check(z.int(), z.minimum(100)), 3000),
  JWT_SECRET: optional.check(
    z.refine((v) => v === undefined || v.length >= 32, "JWT_SECRET은 32자 이상이어야 합니다."),
  ),
  CORS_ORIGINS: z._default(z.string(), "http://localhost:5173,http://localhost:5174"),
  ALADIN_TTB_KEY: optional,
  ALADIN_TIMEOUT_MS: z._default(z.coerce.number().check(z.int(), z.minimum(100)), 4000),
  S3_ENDPOINT: optional,
  S3_REGION: z._default(z.string(), "auto"),
  S3_BUCKET: optional,
  S3_ACCESS_KEY_ID: optional,
  S3_SECRET_ACCESS_KEY: optional,
  S3_PUBLIC_URL: optional,
  SMTP_URL: optional,
  MAIL_FROM: z._default(z.string(), "R0 도서관 <no-reply@r0.example>"),
  UPLOAD_DIR: z._default(z.string(), ".data/uploads"),
});

export type Env = z.infer<typeof envSchema>;

export function readEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`환경 변수가 올바르지 않습니다.\n${lines}`);
  }
  return result.data;
}
