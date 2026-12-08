// [파일 설명] 책의 대출 가능 여부 배지(가능 n/전체, 모두 대출 중·예약 n명, 복본 없음)
import * as s from "./book.css.ts";

// 배지가 받는 숫자 세 개: 전체 복본 수, 지금 빌릴 수 있는 수, 기다리는 예약 수
export interface AvailabilityProps {
  total: number;
  available: number;
  waiting: number;
}

// 색(초록·주황·회색)만으로 구분하지 않도록 상태를 글로도 함께 적습니다(색을 구별하기 어려운 사람도 알 수 있게).
export function Availability({ total, available, waiting }: AvailabilityProps) {
  // 소장 복본이 하나도 없으면(모두 분실 등) 가장 먼저 걸러 냅니다(early return).
  if (total === 0) return <span className={`${s.badge} ${s.none}`}>소장 복본 없음</span>;
  // 한 권이라도 서가에 있으면 "대출 가능 남은/전체"
  if (available > 0) {
    return (
      <span className={`${s.badge} ${s.ok}`}>
        대출 가능 {available}/{total}
      </span>
    );
  }
  // 모두 대출 중이면 기다리는 사람 수도 알려 줍니다(0명이면 생략).
  return (
    <span className={`${s.badge} ${s.busy}`}>
      모두 대출 중{waiting > 0 ? ` · 예약 ${waiting}명` : ""}
    </span>
  );
}
