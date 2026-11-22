// API 서버 시작: node src/server.ts (환경 변수는 .env.example 참고)
import { buildApp } from "./app.ts";
import { readEnv } from "./env.ts";

const env = readEnv();
const { app, handle } = await buildApp({ env, logger: true });
await app.listen({ port: env.PORT, host: env.HOST });
app.log.info(
  `R0 API: http://${env.HOST}:${env.PORT} (DB: ${handle.kind}${handle.fallback ? ", 대체" : ""})`,
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void app.close().then(() => process.exit(0));
  });
}
