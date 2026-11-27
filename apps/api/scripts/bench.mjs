// API 부하 측정(로컬 전용). 운영 서버·DB에는 절대 돌리지 않는다.
// 이 프로세스 안에서 PGlite(메모리)·데모 시드로 서버를 빈 포트에 띄우고 autocannon으로 잰다.
// 실행: pnpm bench:api  (BENCH_SECONDS=10, BENCH_CONNECTIONS=20으로 바꿀 수 있음)
import process from "node:process";

import autocannon from "autocannon";

import { buildApp } from "../src/app.ts";
import { readEnv } from "../src/env.ts";

const seconds = Number(process.env.BENCH_SECONDS ?? 10);
const connections = Number(process.env.BENCH_CONNECTIONS ?? 20);
const env = readEnv({
  R0_DEMO: "1",
  JWT_SECRET: "bench-only-secret-".padEnd(40, "x"),
  HOST: "127.0.0.1",
});
const { app, handle } = await buildApp({ env });
await app.listen({ port: 0, host: "127.0.0.1" });
const address = app.server.address();
if (!address || typeof address === "string") throw new Error("포트를 알 수 없습니다.");
const base = `http://127.0.0.1:${address.port}`;

const login = await fetch(`${base}/api/auth/demo`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ role: "librarian" }),
});
const { token } = await login.json();

const targets = [
  ["상태", "/api/health", {}],
  ["검색(한강)", `/api/books?q=${encodeURIComponent("한강")}`, {}],
  ["분야 필터", `/api/books?category=${encodeURIComponent("추리소설")}&available=1`, {}],
  ["책 상세", "/api/books/9788936433598", {}],
  ["사서 통계", "/api/admin/stats", { authorization: `Bearer ${token}` }],
];

console.info(
  `R0 API 부하 측정: ${base} · DB ${handle.kind} · ${seconds}초 · 동시 연결 ${connections}\n`,
);
const rows = [];
for (const [name, path, headers] of targets) {
  const result = await autocannon({
    url: `${base}${path}`,
    connections,
    duration: seconds,
    headers,
  });
  rows.push({
    경로: name,
    "요청/초(평균)": Math.round(result.requests.average),
    "지연 p50(ms)": result.latency.p50,
    "지연 p99(ms)": result.latency.p99,
    "오류·시간 초과": result.errors + result.timeouts,
    "2xx 아님": result.non2xx,
  });
}
const heads = Object.keys(rows[0] ?? {});
console.info(`| ${heads.join(" | ")} |\n| ${heads.map(() => "---").join(" | ")} |`);
for (const row of rows) console.info(`| ${heads.map((h) => row[h]).join(" | ")} |`);
await app.close();
