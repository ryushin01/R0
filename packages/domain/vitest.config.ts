import { coverage } from "@r0/config/coverage";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { coverage: coverage({ lines: 94, statements: 93, functions: 84, branches: 78 }) },
});
