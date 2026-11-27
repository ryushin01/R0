import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fireEvent, userEvent, within } from "storybook/test";

import { ResizeHandle } from "./ResizeHandle.tsx";

const MIN = 184;
const MAX = 360;
const DEFAULT = 232;

/** 왼쪽 메뉴 영역과 본문 사이에 손잡이를 둔 예 */
function SplitDemo({ initial = DEFAULT }: { initial?: number }) {
  const [width, setWidth] = useState(initial);
  return (
    <div style={{ display: "flex", height: 220, border: "1px solid rgba(233,230,226,0.22)" }}>
      <nav
        id="story-sider"
        aria-label="예시 메뉴"
        style={{ width, flex: "none", padding: 16, overflow: "hidden" }}
      >
        <p style={{ margin: 0 }}>메뉴 폭 {width}px</p>
      </nav>
      <ResizeHandle
        value={width}
        min={MIN}
        max={MAX}
        defaultValue={DEFAULT}
        controls="story-sider"
        label="메뉴 폭 조절"
        onChange={setWidth}
      />
      <main style={{ flex: 1, padding: 16 }}>본문</main>
    </div>
  );
}

const meta = {
  title: "공통/폭 조절 손잡이",
  component: SplitDemo,
} satisfies Meta<typeof SplitDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 기본: Story = {};
export const 최대폭: Story = { args: { initial: MAX } };

export const 키보드조절: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const handle = canvas.getByRole("separator", { name: "메뉴 폭 조절" });
    await userEvent.tab();
    await expect(handle).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(handle).toHaveAttribute("aria-valuenow", String(DEFAULT + 16));
    await userEvent.keyboard("{End}");
    await expect(handle).toHaveAttribute("aria-valuenow", String(MAX));
    await userEvent.keyboard("{Home}");
    await expect(handle).toHaveAttribute("aria-valuenow", String(MIN));
    await userEvent.keyboard("{Enter}");
    await expect(handle).toHaveAttribute("aria-valuenow", String(DEFAULT));
  },
};

export const 끌어서조절: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const handle = canvas.getByRole("separator", { name: "메뉴 폭 조절" });
    fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientX: 300 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 340 });
    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 340 });
    await expect(handle).toHaveAttribute("aria-valuenow", String(DEFAULT + 40));
    await userEvent.dblClick(handle);
    await expect(handle).toHaveAttribute("aria-valuenow", String(DEFAULT));
  },
};
