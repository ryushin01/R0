import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { HudButton } from "./HudButton.tsx";

const meta = {
  title: "공통/HUD 버튼",
  component: HudButton,
  args: { children: "검색 시작" },
} satisfies Meta<typeof HudButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 기본: Story = {};
export const 크게: Story = { args: { size: "lg", children: "Begin the search" } };
export const 강조: Story = { args: { tone: "accent", children: "이용자로 둘러보기" } };
export const 위험: Story = { args: { tone: "danger", children: "예약 취소" } };
export const 막힘: Story = { args: { disabled: true, children: "연장" } };
export const 키보드초점: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "검색 시작" })).toHaveFocus();
  },
};
