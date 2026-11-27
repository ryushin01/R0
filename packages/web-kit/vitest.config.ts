import { coverage } from "@r0/config/coverage";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    coverage: coverage({ lines: 97, statements: 92, functions: 90, branches: 90 }),
  },
});
