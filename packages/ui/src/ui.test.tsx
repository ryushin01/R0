import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { BookCover } from "./components/BookCover.tsx";
import { TextField } from "./components/Field.tsx";
import { Opening } from "./components/Opening.tsx";
import { PULSE_MIN_OPACITY, STATUS_ALPHA, STATUS_RGB } from "./components/opening-pulse.ts";
import { ResizeHandle } from "./components/ResizeHandle.tsx";

function Resizable({ onChange }: { onChange?: (w: number) => void }) {
  const [width, setWidth] = useState(232);
  return (
    <>
      <nav id="side" aria-label="메뉴" />
      <ResizeHandle
        value={width}
        min={184}
        max={360}
        defaultValue={232}
        controls="side"
        label="사이드바 폭 조절"
        onChange={(w) => {
          setWidth(w);
          onChange?.(w);
        }}
      />
    </>
  );
}

describe("공통 화면 요소", () => {
  it("입력칸 오류를 aria-invalid·aria-describedby로 잇는다", () => {
    render(<TextField label="이용증 번호" hint="숫자 8자리" error="형식이 틀립니다." />);
    const input = screen.getByRole("textbox", { name: "이용증 번호" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("숫자 8자리 형식이 틀립니다.");
  });

  it("표지 주소가 없으면 생성 표지를, 있으면 출처와 함께 그림을 보인다", () => {
    const { rerender } = render(<BookCover title="흰" author="한강" kdc="800" />);
    expect(screen.getByRole("img", { name: "「흰」 생성 표지" })).toBeInTheDocument();
    rerender(
      <BookCover
        title="흰"
        author="한강"
        kdc="800"
        coverUrl="https://example.com/c.jpg"
        coverCredit="표지: YES24"
      />,
    );
    expect(screen.getByRole("img", { name: "「흰」 표지" })).toBeInTheDocument();
    expect(screen.getByText("표지: YES24")).toBeInTheDocument();
  });

  it("표지 출처에 상품 주소가 있으면 새 창 링크로 건다", () => {
    render(
      <BookCover
        title="흰"
        author="한강"
        kdc="800"
        coverUrl="https://image.yes24.com/goods/1/L"
        coverCredit="표지: YES24"
        coverHref="https://www.yes24.com/product/goods/1"
      />,
    );
    expect(screen.getByRole("link", { name: /표지: YES24/ })).toHaveAttribute(
      "href",
      "https://www.yes24.com/product/goods/1",
    );
  });

  it("표지 그림을 받지 못하면 생성 표지로 대신한다", () => {
    render(
      <BookCover
        title="흰"
        author="한강"
        kdc="800"
        coverUrl="https://image.yes24.com/goods/1/L"
        coverCredit="표지: YES24"
      />,
    );
    fireEvent.error(screen.getByRole("img", { name: "「흰」 표지" }));
    expect(screen.getByRole("img", { name: "「흰」 생성 표지" })).toBeInTheDocument();
  });

  it("생성 표지는 책(seed)마다 무늬가 다르고 분야가 같으면 바탕색이 같다", () => {
    const { container } = render(
      <>
        <BookCover
          title="가"
          author="갑"
          kdc="800"
          category="추리소설"
          seed="9788960177758"
          decorative
        />
        <BookCover
          title="나"
          author="을"
          kdc="800"
          category="추리소설"
          seed="9788960177789"
          decorative
        />
        <BookCover
          title="다"
          author="병"
          kdc="800"
          category="추리소설"
          seed="9788936433598"
          decorative
        />
      </>,
    );
    const covers = [...container.querySelectorAll("[data-pattern]")];
    expect(covers).toHaveLength(3);
    const markup = new Set(covers.map((c) => c.querySelector("svg")?.innerHTML));
    expect(markup.size).toBe(3);
    const styles = new Set(covers.map((c) => c.getAttribute("style")));
    expect(styles.size).toBe(1);
  });

  it("폭 조절 손잡이는 창 나누기 역할과 값·범위·조절 대상을 알린다", () => {
    render(<Resizable />);
    const handle = screen.getByRole("separator", { name: "사이드바 폭 조절" });
    expect(handle).toHaveAttribute("aria-orientation", "vertical");
    expect(handle).toHaveAttribute("aria-valuenow", "232");
    expect(handle).toHaveAttribute("aria-valuemin", "184");
    expect(handle).toHaveAttribute("aria-valuemax", "360");
    expect(handle).toHaveAttribute("aria-controls", "side");
    expect(handle).toHaveAttribute("tabindex", "0");
  });

  it("생성 표지는 책(seed)마다 무늬가 다르고 분야가 같으면 바탕색이 같다", () => {
    const { container } = render(
      <>
        <BookCover
          title="가"
          author="갑"
          kdc="800"
          category="추리소설"
          seed="9788960177758"
          decorative
        />
        <BookCover
          title="나"
          author="을"
          kdc="800"
          category="추리소설"
          seed="9788960177789"
          decorative
        />
        <BookCover
          title="다"
          author="병"
          kdc="800"
          category="추리소설"
          seed="9788936433598"
          decorative
        />
      </>,
    );
    const covers = [...container.querySelectorAll("[data-pattern]")];
    expect(covers).toHaveLength(3);
    const markup = new Set(covers.map((c) => c.querySelector("svg")?.innerHTML));
    expect(markup.size).toBe(3);
    const styles = new Set(covers.map((c) => c.getAttribute("style")));
    expect(styles.size).toBe(1);
  });

  it("폭 조절 손잡이는 ←/→(Shift는 크게)·Home/End·Enter로 조절하고 범위를 넘지 않는다", async () => {
    const user = userEvent.setup();
    render(<Resizable />);
    const handle = screen.getByRole("separator", { name: "사이드바 폭 조절" });
    await user.tab();
    expect(handle).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(handle).toHaveAttribute("aria-valuenow", "248");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(handle).toHaveAttribute("aria-valuenow", "184");
    await user.keyboard("{ArrowLeft}");
    expect(handle).toHaveAttribute("aria-valuenow", "184");
    await user.keyboard("{End}");
    expect(handle).toHaveAttribute("aria-valuenow", "360");
    await user.keyboard("{Home}");
    expect(handle).toHaveAttribute("aria-valuenow", "184");
    await user.keyboard("{Enter}");
    expect(handle).toHaveAttribute("aria-valuenow", "232");
  });

  it("생성 표지는 책(seed)마다 무늬가 다르고 분야가 같으면 바탕색이 같다", () => {
    const { container } = render(
      <>
        <BookCover
          title="가"
          author="갑"
          kdc="800"
          category="추리소설"
          seed="9788960177758"
          decorative
        />
        <BookCover
          title="나"
          author="을"
          kdc="800"
          category="추리소설"
          seed="9788960177789"
          decorative
        />
        <BookCover
          title="다"
          author="병"
          kdc="800"
          category="추리소설"
          seed="9788936433598"
          decorative
        />
      </>,
    );
    const covers = [...container.querySelectorAll("[data-pattern]")];
    expect(covers).toHaveLength(3);
    const markup = new Set(covers.map((c) => c.querySelector("svg")?.innerHTML));
    expect(markup.size).toBe(3);
    const styles = new Set(covers.map((c) => c.getAttribute("style")));
    expect(styles.size).toBe(1);
  });

  it("폭 조절 손잡이는 포인터로 끌면 폭이 바뀌고, 더블클릭하면 기본 폭으로 돌아간다", async () => {
    const onChange = vi.fn();
    render(<Resizable onChange={onChange} />);
    const handle = screen.getByRole("separator", { name: "사이드바 폭 조절" });
    fireEvent.pointerDown(handle, { pointerId: 7, button: 0, clientX: 240 });
    fireEvent.pointerMove(handle, { pointerId: 7, clientX: 300 });
    expect(handle).toHaveAttribute("aria-valuenow", "292");
    fireEvent.pointerMove(handle, { pointerId: 7, clientX: 900 });
    expect(handle).toHaveAttribute("aria-valuenow", "360");
    fireEvent.pointerUp(handle, { pointerId: 7, clientX: 900 });
    // 손을 뗀 뒤의 움직임은 무시한다
    fireEvent.pointerMove(handle, { pointerId: 7, clientX: 100 });
    expect(handle).toHaveAttribute("aria-valuenow", "360");
    await userEvent.dblClick(handle);
    expect(handle).toHaveAttribute("aria-valuenow", "232");
    expect(onChange).toHaveBeenLastCalledWith(232);
  });
});

describe("오프닝 화면", () => {
  it("준비 중에는 상태로, 실패하면 경고로 안내한다", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const { rerender } = render(<Opening status="서가를 불러오는 중" />);
    expect(screen.getByRole("heading", { name: "R0: Read Zero" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("서가를 불러오는 중");
    rerender(<Opening status="서가를 불러오는 중" error="준비하지 못했습니다." />);
    expect(screen.getByRole("alert")).toHaveTextContent("준비하지 못했습니다.");
  });
});

type Rgb = readonly [number, number, number];

/** WCAG 상대 휘도(sRGB 채널을 선형 값으로 바꿔 가중합) */
function luminance([r, g, b]: Rgb) {
  const linear = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** 반투명한 앞 색을 배경 위에 겹친 실제 색 */
function blend(front: Rgb, back: Rgb, alpha: number): Rgb {
  return [
    front[0] * alpha + back[0] * (1 - alpha),
    front[1] * alpha + back[1] * (1 - alpha),
    front[2] * alpha + back[2] * (1 - alpha),
  ];
}

function contrast(a: Rgb, b: Rgb) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

describe("오프닝 준비 문구 대비", () => {
  // 문구 뒤에 올 수 있는 배경 전부(theme.css.ts·starfield.css.ts의 색)
  const gradientPeak: Rgb = [16, 22, 29];
  const backgrounds: [string, Rgb][] = [
    ["바탕(#05080b)", [5, 8, 11]],
    ["행성 안쪽(#020304)", [2, 3, 4]],
    ["그라데이션 가장 밝은 곳(#10161d)", gradientPeak],
    // 주사선은 흰색 2.5%를 screen으로 겹치며, screen에서 흰색은 그만큼 흰색을 섞는 것과 같습니다.
    ["그라데이션 가장 밝은 곳 + 주사선", blend([255, 255, 255], gradientPeak, 0.025)],
  ];

  it.each(backgrounds)("깜빡임이 가장 흐린 순간에도 %s 위에서 4.5:1을 넘는다", (_name, bg) => {
    // 글자 투명도와 깜빡임 불투명도는 곱해져 적용됩니다.
    const text = blend(STATUS_RGB, bg, STATUS_ALPHA * PULSE_MIN_OPACITY);
    expect(contrast(text, bg)).toBeGreaterThan(4.5);
  });

  it("가장 흐린 불투명도는 4.5:1을 넘는 가장 작은 값(0.01 단위)이다", () => {
    const worst = (opacity: number) =>
      Math.min(
        ...backgrounds.map(([, bg]) => contrast(blend(STATUS_RGB, bg, STATUS_ALPHA * opacity), bg)),
      );
    // 깜빡임이 사라지지 않게, 한 단계만 더 흐리면 기준에 못 미치는 값이어야 합니다.
    expect(worst(PULSE_MIN_OPACITY - 0.01)).toBeLessThan(4.5);
    expect(PULSE_MIN_OPACITY).toBeLessThan(1);
  });
});
