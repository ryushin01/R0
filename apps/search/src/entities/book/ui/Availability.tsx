import * as s from "./book.css.ts";

export interface AvailabilityProps {
  total: number;
  available: number;
  waiting: number;
}

/** 대출 가능 여부. 색만으로 구분하지 않도록 글로 함께 적는다. */
export function Availability({ total, available, waiting }: AvailabilityProps) {
  if (total === 0) return <span className={`${s.badge} ${s.none}`}>소장 복본 없음</span>;
  if (available > 0) {
    return (
      <span className={`${s.badge} ${s.ok}`}>
        대출 가능 {available}/{total}
      </span>
    );
  }
  return (
    <span className={`${s.badge} ${s.busy}`}>
      모두 대출 중{waiting > 0 ? ` · 예약 ${waiting}명` : ""}
    </span>
  );
}
