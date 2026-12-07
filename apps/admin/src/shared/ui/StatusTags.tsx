// [파일 설명] 대출·예약 상태를 색 태그로 보여 주는 작은 컴포넌트들
import type { Loan, Reservation } from "@r0/domain";
import { dueLabel } from "@r0/web-kit";
import { Tag } from "antd";

// 대출 상태: 반납됨(연체했었으면 그 일수), 연체 중(빨강), 빌리는 중(남은 날짜)
export function LoanStatusTag({ loan }: { loan: Loan }) {
  if (loan.returnedAt)
    return <Tag>{loan.overdueDays > 0 ? `반납 · ${loan.overdueDays}일 연체` : "반납"}</Tag>;
  if (loan.overdueDays > 0) return <Tag color="error">{loan.overdueDays}일 연체</Tag>;
  return <Tag color="processing">{dueLabel(loan.dueAt)}</Tag>;
}

// 예약 상태별 문구와 색. Record<상태, …>라 상태가 늘면 여기도 채우라고 TypeScript가 알려 줍니다.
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
