import "../src/fonts/search.ts";
import "../src/theme.css.ts";

import type { Preview } from "@storybook/react-vite";

import { CrtFilters } from "../src/components/CrtFilters.tsx";

const preview: Preview = {
  parameters: {
    layout: "padded",
    // 접근성 위반(axe)이 있으면 스토리 테스트를 실패시킨다.
    a11y: { test: "error" },
    backgrounds: { disable: true },
  },
  decorators: [
    (Story) => (
      <div
        lang="ko"
        style={{ background: "#05080b", color: "#c6f5ff", padding: 24, minHeight: 200 }}
      >
        <CrtFilters />
        <Story />
      </div>
    ),
  ],
};

export default preview;
