import type { Meta, StoryObj } from "@storybook/react-vite";

import { Logo } from "./Logo.tsx";
import { ScrollCue } from "./ScrollCue.tsx";
import { StatusBanner } from "./StatusBanner.tsx";

const meta = {
  title: "공통/틀 요소",
  component: StatusBanner,
  args: { children: "서버에 닿지 않아 브라우저 안의 오프라인 데이터로 표시 중입니다." },
} satisfies Meta<typeof StatusBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 안내띠: Story = {};
export const 로고와스크롤: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 32, alignItems: "center" }}>
      <Logo size={72} title="R0" />
      <ScrollCue onClick={() => undefined} />
    </div>
  ),
};
