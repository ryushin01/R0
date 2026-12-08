// [파일 설명] @r0/core의 입구. 서버(Fastify)와 브라우저 데모(PGlite + MSW)가 같은 업무 로직을 쓰도록 여기서 내보냅니다. Node 전용 API를 쓰지 않습니다(Web Crypto·jose).
export * from "./auth.ts";
export * from "./catalog.ts";
// 타입만 내보내는 것은 export type으로 적어, 빌드 결과에서 지워지게 합니다.
export type { Actor, Ctx, Hooks, ReservationReadyNotice } from "./context.ts";
export * from "./db.ts";
export * from "./errors.ts";
export * from "./library.ts";
export * from "./migrations.ts";
export { DEMO_ACCOUNTS } from "./people.ts";
export * from "./router.ts";
export * from "./seed.ts";
