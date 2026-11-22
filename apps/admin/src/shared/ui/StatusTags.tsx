import type { Loan, Reservation } from "@r0/domain";
import { Tag } from "antd";

import { dueLabel } from "../lib/format.ts";

export function LoanStatusTag({ loan }: { loan: Loan }) {
  if (loan.returnedAt)
    return <Tag>{loan.overdueDays > 0 ? `반납 · ${loan.overdueDays}일 연체` : "반납"}</Tag>;
  if (loan.overdueDays > 0) return <Tag color="error">{loan.overdueDays}일 연체</Tag>;
  return <Tag color="processing">{dueLabel(loan.dueAt)}</Tag>;
}

const RESERVATION: Record<Reservation["status"], { text: string; color?: string }> = {
  waiting: { text: "대기", color: "processing" },
  ready: { text: "보관 중", color: "success" },
  fulfilled: { text: "대출 완료" },
  cancelled: { text: "취소" },
  expired: { text: "기한 지남", color: "warning" },
};

export function ReservationStatusTag({ reservation }: { reservation: Reservation }) {
  const r = RESERVATION[reservation.status];
  return (
    <Tag color={r.color}>
      {r.text}
      {reservation.status === "waiting" && reservation.position
        ? ` ${reservation.position}번째`
        : ""}
    </Tag>
  );
}
