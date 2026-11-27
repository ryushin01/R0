import { fileURLToPath } from "node:url";

import { coverage } from "@r0/config/coverage";
import { vanillaExtract } from "@r0/config/vanilla-extract";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

import { feedPlugin } from "./feed-plugin.ts";

export default defineConfig({
  plugins: [react(), vanillaExtract(), feedPlugin()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // PGlite는 wasm·데이터 파일을 직접 불러오므로 미리 묶지 않는다.
  optimizeDeps: { exclude: ["@electric-sql/pglite"] },
  worker: { format: "es" },
  build: { target: "es2023", sourcemap: false, chunkSizeWarningLimit: 1200 },
  server: { port: 5173 },
  preview: { port: 5173 },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/shared/lib/test-setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "feed-plugin.test.ts"],
    // main.tsx는 화면을 붙이는 시작점이라 E2E가 검사한다.
    coverage: coverage(
      { lines: 33, statements: 35, functions: 26, branches: 32 },
      { include: ["src/**/*.{ts,tsx}", "feed-plugin.ts"], exclude: ["src/main.tsx"] },
    ),
  },
});
