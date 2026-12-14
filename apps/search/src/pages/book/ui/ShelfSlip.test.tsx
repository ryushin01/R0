import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ShelfSlip } from "./ShelfSlip.tsx";

const book = { title: "소년이 온다", author: "한강" };
const copy = { callNumber: "813.6-한12ㅅ", location: "2층 문학 서가" };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("청구기호 쪽지 인쇄", () => {
  it("쪽지에는 제목·저자·청구기호·위치가 들어간다", () => {
    render(<ShelfSlip book={book} copy={copy} />);
    const slip = screen.getByRole("group", { name: "청구기호 쪽지" });
    expect(slip).toHaveTextContent("소년이 온다");
    expect(slip).toHaveTextContent("한강");
    expect(slip).toHaveTextContent("813.6-한12ㅅ");
    expect(slip).toHaveTextContent("2층 문학 서가");
  });

  it("버튼을 누르면 쪽지만 보이게 표시한 뒤 인쇄 창을 열고, 인쇄가 끝나면 표시를 지운다", async () => {
    const print = vi.fn(() => {
      // 인쇄 창이 떠 있는 동안에는 쪽지만 인쇄되도록 html에 표시가 붙어 있어야 합니다.
      expect(document.documentElement.dataset.print).toBe("slip");
    });
    vi.stubGlobal("print", print);
    render(<ShelfSlip book={book} copy={copy} />);
    await userEvent.click(screen.getByRole("button", { name: "청구기호 쪽지 인쇄" }));
    expect(print).toHaveBeenCalledOnce();
    window.dispatchEvent(new Event("afterprint"));
    expect(document.documentElement.dataset.print).toBeUndefined();
  });
});
