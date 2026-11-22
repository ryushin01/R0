import type { Loan, Reservation } from "@r0/domain";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SimpleList } from "./SimpleList.tsx";
import { LoanStatusTag, ReservationStatusTag } from "./StatusTags.tsx";

const loan: Loan = {
  id: "l1",
  copyId: "R0-000001",
  bookId: "b",
  title: "채식주의자",
  author: "한강",
  patronId: "p",
  patronName: "이하늘",
  cardNo: "20260001",
  loanedAt: "2026-11-01T00:00:00Z",
  dueAt: "2026-11-15T14:59:59Z",
  returnedAt: null,
  renewCount: 0,
  overdueDays: 3,
  reserved: false,
};

describe("사서 콘솔 공통 요소", () => {
  it("목록이 비면 안내 문구를, 있으면 ul/li로 보여 준다", () => {
    const { rerender } = render(
      <SimpleList items={[]} itemKey={(x: string) => x} render={(x) => x} empty="비었습니다" />,
    );
    expect(screen.getByText("비었습니다")).toBeInTheDocument();
    rerender(
      <SimpleList
        items={["가", "나"]}
        itemKey={(x) => x}
        render={(x) => x}
        empty="비었습니다"
        label="목록"
      />,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("연체·반납·대기 순번을 글로 표시한다", () => {
    render(<LoanStatusTag loan={loan} />);
    expect(screen.getByText("3일 연체")).toBeInTheDocument();
    const reservation: Reservation = {
      id: "r",
      bookId: "b",
      title: "t",
      author: "a",
      patronId: "p",
      patronName: "n",
      cardNo: "c",
      status: "waiting",
      position: 2,
      copyId: null,
      createdAt: "2026-11-01T00:00:00Z",
      readyUntil: null,
    };
    render(<ReservationStatusTag reservation={reservation} />);
    expect(screen.getByText("대기 2번째")).toBeInTheDocument();
  });
});
