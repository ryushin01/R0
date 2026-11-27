import { baseConfig } from "@r0/config/eslint";

export default [
  ...baseConfig({ react: true }),
  { ignores: ["storybook-static/**"] },
  {
    // 폭 조절 손잡이는 ARIA 창 나누기(window splitter) 패턴이라 초점을 받는 role="separator"가 조작 요소다.
    // jsx-a11y는 separator를 늘 비대화형으로 보므로, 이 파일에서만 두 규칙을 separator에 맞게 푼다.
    // 키보드·포인터 동작과 aria-valuenow/min/max는 ui.test.tsx와 스토리(axe)가 검사한다.
    files: ["src/components/ResizeHandle.tsx"],
    rules: {
      "jsx-a11y/no-noninteractive-tabindex": [
        "error",
        { tags: [], roles: ["tabpanel", "separator"], allowExpressionValues: true },
      ],
      "jsx-a11y/no-noninteractive-element-interactions": "off",
    },
  },
];
