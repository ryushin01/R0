import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BookCover } from "./components/BookCover.tsx";
import { TextField } from "./components/Field.tsx";

describe("공통 화면 요소", () => {
  it("입력칸 오류를 aria-invalid·aria-describedby로 잇는다", () => {
    render(<TextField label="이용증 번호" hint="숫자 8자리" error="형식이 틀립니다." />);
    const input = screen.getByRole("textbox", { name: "이용증 번호" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("숫자 8자리 형식이 틀립니다.");
  });

  it("표지 주소가 없으면 기본 썸네일를, 있으면 출처와 함께 그림을 보인다", () => {
    const { rerender } = render(<BookCover title="흰" author="한강" kdc="800" />);
    expect(screen.getByRole("img", { name: "「흰」 기본 표지" })).toBeInTheDocument();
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

  it("표지 그림을 받지 못하면 기본 썸네일로 대신한다", () => {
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
    expect(screen.getByRole("img", { name: "「흰」 기본 표지" })).toBeInTheDocument();
  });
});
