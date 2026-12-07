// [파일 설명] API 서버 시작: node src/server.ts (빌드 없이 Node가 TypeScript를 바로 실행, 환경 변수는 .env.example 참고)
import { buildApp } from "./app.ts";
import { readEnv } from "./env.ts";

const env = readEnv();
// 최상위 await: ES 모듈은 함수 밖에서도 await를 쓸 수 있습니다.
const { app, handle } = await buildApp({ env, logger: true });
await app.listen({ port: env.PORT, host: env.HOST });
app.log.info(
  `R0 API: http://${env.HOST}:${env.PORT} (DB: ${handle.kind}${handle.fallback ? ", 대체" : ""})`,
);

// Ctrl+C·컨테이너 종료 신호를 받으면 연결·DB를 정리하고 끝냅니다.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void app.close().then(() => process.exit(0));
  });
}
