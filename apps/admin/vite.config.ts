import { fileURLToPath } from "node:url";

import { coverage } from "@r0/config/coverage";
import { vanillaExtract } from "@r0/config/vanilla-extract";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), vanillaExtract()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // PGlite는 wasm·데이터 파일을 직접 불러오므로 미리 묶지 않는다.
  optimizeDeps: { exclude: ["@electric-sql/pglite"] },
  worker: { format: "es" },
  build: {
    target: "es2023",
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    // Rolldown 1.4(Vite 8.4)의 중복 동적 로드 피하기가 지연 로딩하던 antd 공용 조각을 첫 화면 index에 합쳐
    // 첫 화면 JS가 40 kB → 225 kB(brotli)로 커지므로 끈다. 공용 조각 합치기(mergeCommonChunks)는 그대로 둔다.
    rolldownOptions: { experimental: { chunkOptimization: { avoidRedundantChunkLoads: false } } },
  },
  server: { port: 5174 },
  preview: { port: 5174 },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/shared/lib/test-setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: coverage(
      { lines: 14, statements: 15, functions: 11, branches: 16 },
      { exclude: ["src/main.tsx"] },
    ),
  },
});
