// R0 공통 ESLint 설정. TypeScript strict 규칙, 가져오기 정렬, React(Hooks·jsx-a11y recommended 전부)를 켠다.
import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import globals from "globals";
import tseslint from "typescript-eslint";

/** @param {{ react?: boolean, node?: boolean }} options */
export function baseConfig({ react = false, node = false } = {}) {
  return tseslint.config(
    {
      ignores: [
        "dist/**",
        "dist-*/**",
        "storybook-static/**",
        "coverage/**",
        ".lighthouseci/**",
        "public/mockServiceWorker.js",
      ],
    },
    js.configs.recommended,
    ...tseslint.configs.strict,
    {
      languageOptions: {
        globals: { ...(node ? globals.node : {}), ...(react ? globals.browser : {}) },
      },
      plugins: { "simple-import-sort": simpleImportSort },
      rules: {
        "simple-import-sort/imports": "error",
        "simple-import-sort/exports": "error",
        "@typescript-eslint/consistent-type-imports": "error",
        "@typescript-eslint/no-explicit-any": "error",
        "@typescript-eslint/ban-ts-comment": "error",
        // `as const`만 허용하고 그 밖의 타입 단언은 쓰지 않는다.
        "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
        "no-console": ["error", { allow: ["warn", "error", "info"] }],
      },
    },
    ...(react
      ? [
          jsxA11y.flatConfigs.recommended,
          {
            // 가로로 스크롤되는 표 감싸개(role="region" + 이름)는 키보드로 스크롤하도록 초점을 받아야 한다
            // (axe scrollable-region-focusable). 그 밖의 비대화형 요소 tabIndex는 계속 막는다.
            rules: {
              "jsx-a11y/no-noninteractive-tabindex": [
                "error",
                { tags: [], roles: ["tabpanel", "region"], allowExpressionValues: true },
              ],
            },
          },
          {
            plugins: { "react-hooks": reactHooks },
            rules: reactHooks.configs.recommended.rules,
          },
        ]
      : []),
  );
}
