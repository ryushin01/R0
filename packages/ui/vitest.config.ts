import { coverage } from "@r0/config/coverage";
import { vanillaExtract } from "@r0/config/vanilla-extract";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), vanillaExtract()],
  // 스토리 테스트가 처음 돌 때 의존성을 다시 묶느라 모듈을 못 찾는 일이 없게 미리 묶어 둔다.
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@storybook/react-vite",
      "@storybook/react-vite > @storybook/react-dom-shim",
      "storybook/test",
    ],
  },
  test: {
    coverage: coverage({ lines: 52, statements: 51, functions: 57, branches: 51 }),
    projects: [
      // 단위 테스트(pnpm test)
      {
        extends: true,
        test: {
          name: "unit",
          environment: "jsdom",
          include: ["src/**/*.test.{ts,tsx}"],
          setupFiles: ["./src/test-setup.ts"],
        },
      },
      // 모든 스토리를 실제 브라우저(Chromium)에서 그리고 axe로 검사(pnpm test:stories)
      {
        extends: true,
        plugins: [storybookTest({ configDir: ".storybook" })],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
