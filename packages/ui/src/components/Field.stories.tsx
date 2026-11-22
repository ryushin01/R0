import type { Meta, StoryObj } from "@storybook/react-vite";

import { CheckboxField, SelectField, TextField } from "./Field.tsx";

const meta = {
  title: "공통/입력칸",
  component: TextField,
  args: { label: "이용증 번호", hint: "숫자 8자리", name: "cardNo" },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 기본: Story = {};
export const 오류: Story = {
  args: { error: "이용증 번호는 숫자 8자리입니다.", defaultValue: "123" },
};
export const 선택과체크: Story = {
  render: () => (
    <div style={{ display: "grid", gap: 16, maxWidth: 320 }}>
      <SelectField label="정렬" defaultValue="relevance">
        <option value="relevance">정확도순</option>
        <option value="newest">최신 출판순</option>
      </SelectField>
      <CheckboxField label="지금 빌릴 수 있는 책만" defaultChecked />
    </div>
  ),
};
