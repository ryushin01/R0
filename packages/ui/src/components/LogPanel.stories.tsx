import type { Meta, StoryObj } from "@storybook/react-vite";

import { LogPanel } from "./LogPanel.tsx";

const meta = {
  title: "공통/로그 패널",
  component: LogPanel,
  args: {
    label: "Shelf 08/10 · KDC 800",
    heading: "800 문학 · LITERATURE",
    showHeading: true,
    id: "story-log",
    children: <p style={{ margin: 0 }}>1층 문학 자료실 · 장서 87권 · 지금 빌릴 수 있는 책 61권</p>,
  },
} satisfies Meta<typeof LogPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 기본: Story = {};
export const 제목숨김: Story = { args: { showHeading: false } };
