import { coverage } from "@r0/config/coverage";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    coverage: coverage({ lines: 99, statements: 95, functions: 94, branches: 92 }),
  },
});
