import type { Meta, StoryObj } from "@storybook/react-vite";

import { BookCover } from "./BookCover.tsx";

const meta = {
  title: "공통/표지",
  component: BookCover,
  args: { title: "채식주의자", author: "한강", kdc: "800" },
  decorators: [(Story) => <div style={{ width: 180 }}>{Story()}</div>],
} satisfies Meta<typeof BookCover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 글자표지: Story = {};
export const 역사분류: Story = { args: { title: "난중일기", author: "이순신", kdc: "900" } };
export const 긴제목: Story = {
  args: { title: "그 많던 싱아는 누가 다 먹었을까", author: "박완서" },
};
