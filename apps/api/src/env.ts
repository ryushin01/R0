// [파일 설명] 환경 변수 검증. 값이 없으면 오프라인에서도 도는 기본값(PGlite·스냅숏·로컬 저장)을 씁니다.
import * as z from "zod/mini";

// 선택 값: 빈 문자열·공백만 있으면 없는 것(undefined)으로 봅니다.
const optional = z.pipe(
  z.optional(z.string()),
  z.transform((v) => (v && v.trim() !== "" ? v.trim() : undefined)),
);

const envSchema = z.object({
  // coerce: 환경 변수는 늘 글자라 숫자로 바꿔 확인합니다.
  PORT: z._default(z.coerce.number().check(z.int(), z.minimum(1), z.maximum(65535)), 4000),
  HOST: z._default(z.string(), "127.0.0.1"),
  // "1" 또는 "true"면 데모 모드(공개 비밀번호 데모 계정 허용). 운영 서버에서는 켜지 않습니다.
  R0_DEMO: z.pipe(
    z.optional(z.string()),
    z.transform((v) => v === "1" || v === "true"),
  ),
  DATABASE_URL: optional,
  PGLITE_DATA_DIR: optional,
  DB_TIMEOUT_MS: z._default(z.coerce.number().check(z.int(), z.minimum(100)), 3000),
  // 토큰 서명 비밀값은 추측하기 어렵게 32자 이상만 받습니다.
  JWT_SECRET: optional.check(
    z.refine((v) => v === undefined || v.length >= 32, "JWT_SECRET은 32자 이상이어야 합니다."),
  ),
  CORS_ORIGINS: z._default(z.string(), "http://localhost:5173,http://localhost:5174"),
  YES24_API_KEY: optional,
  YES24_TIMEOUT_MS: z._default(z.coerce.number().check(z.int(), z.minimum(100)), 4000),
  S3_ENDPOINT: optional,
  S3_REGION: z._default(z.string(), "auto"),
  S3_BUCKET: optional,
  S3_ACCESS_KEY_ID: optional,
  S3_SECRET_ACCESS_KEY: optional,
  S3_PUBLIC_URL: optional,
  SMTP_URL: optional,
  MAIL_FROM: z._default(z.string(), "R0 도서관 <no-reply@r0.example>"),
  // 푸시(FCM HTTP v1) 서비스 계정. 셋이 모두 있을 때만 보냅니다.
  FCM_PROJECT_ID: optional,
  FCM_CLIENT_EMAIL: optional,
  FCM_PRIVATE_KEY: optional,
  UPLOAD_DIR: z._default(z.string(), ".data/uploads"),
});

// 스키마에서 타입을 뽑아 씁니다(스키마와 타입이 어긋나지 않음).
export type Env = z.infer<typeof envSchema>;

// 틀린 값이 있으면 무엇이 틀렸는지 모두 모아 알려 주고 서버를 켜지 않습니다.
export function readEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`환경 변수가 올바르지 않습니다.\n${lines}`);
  }
  return result.data;
}
