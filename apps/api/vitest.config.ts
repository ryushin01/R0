import { coverage } from "@r0/config/coverage";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    testTimeout: 30_000,
    hookTimeout: 60_000,
    // server.ts는 환경 변수를 읽고 listen만 하는 시작점이라 뺀다(업무 코드는 app.ts 이하).
    coverage: coverage(
      { lines: 86, statements: 83, functions: 73, branches: 70 },
      { exclude: ["src/server.ts"] },
    ),
  },
});
