import type { Meta, StoryObj } from "@storybook/react-vite";

import { BookCover } from "./BookCover.tsx";

const meta = {
  title: "공통/표지",
  component: BookCover,
  args: {
    title: "채식주의자",
    author: "한강",
    kdc: "800",
    category: "한국소설",
    seed: "9788936433598",
  },
  decorators: [(Story) => <div style={{ width: 180 }}>{Story()}</div>],
} satisfies Meta<typeof BookCover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 글자표지: Story = {};
export const 역사분류: Story = {
  args: {
    title: "난중일기",
    author: "이순신",
    kdc: "900",
    category: "한국사",
    seed: "9788932473901",
  },
};
export const 음반: Story = {
  args: {
    title: "Red Moon: To You My Light",
    author: "마크툽(MAKTUB)",
    kdc: "600",
    category: "가요",
    kind: "music",
    seed: "0190295400712",
  },
};
/** 같은 분야(추리소설)의 책 여섯 권: 바탕색은 같고 무늬가 책마다 다르다 */
export const 같은분야: Story = {
  render: () => (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, width: 420 }}>
      {[
        "9788960177758",
        "9788960177789",
        "9788972756194",
        "9788972750451",
        "9788954620338",
        "9788932917245",
      ].map((seed, i) => (
        <BookCover
          key={seed}
          title={`추리소설 ${i + 1}`}
          author="저자"
          kdc="800"
          category="추리소설"
          seed={seed}
        />
      ))}
    </div>
  ),
};
export const 긴제목: Story = {
  args: { title: "그 많던 싱아는 누가 다 먹었을까", author: "박완서", seed: "9788972756200" },
};
