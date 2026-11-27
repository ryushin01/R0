import { coverage } from "@r0/config/coverage";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    testTimeout: 30_000,
    hookTimeout: 60_000,
    coverage: coverage({ lines: 85, statements: 82, functions: 70, branches: 65 }),
  },
});
