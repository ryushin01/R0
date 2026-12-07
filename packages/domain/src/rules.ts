// 도서관 이용 규칙. 서버·데모·화면 안내가 같은 숫자를 쓴다.
export const RULES = {
  /** 대출 기간(일) */
  loanDays: 14,
  /** 한 번 연장할 때 늘어나는 기간(일) */
  renewDays: 7,
  /** 연장 가능 횟수 */
  maxRenewals: 1,
  /** 한 사람이 동시에 빌릴 수 있는 권수 */
  maxLoans: 5,
  /** 한 사람이 동시에 걸 수 있는 예약 수 */
  maxReservations: 3,
  /** 예약한 책이 돌아온 뒤 보관하는 기간(일) */
  holdDays: 3,
} as const;

const DAY = 24 * 60 * 60 * 1000;

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY);
}

/** 반납 예정일: 대출일로부터 loanDays 뒤, 그날 23:59:59(KST)까지 */
export function dueDate(loanedAt: Date, days: number = RULES.loanDays): Date {
  const kst = new Date(loanedAt.getTime() + 9 * 60 * 60 * 1000);
  const endOfDayKst = Date.UTC(
    kst.getUTCFullYear(),
    kst.getUTCMonth(),
    kst.getUTCDate() + days,
    23,
    59,
    59,
  );
  return new Date(endOfDayKst - 9 * 60 * 60 * 1000);
}

/** 연체 일수. 예정일을 넘긴 날마다 하루(반납했으면 반납일 기준) */
export function overdueDays(dueAt: Date, now: Date): number {
  const diff = now.getTime() - dueAt.getTime();
  return diff <= 0 ? 0 : Math.ceil(diff / DAY);
}

/** 반납 예정일까지 남은 날(오늘이 예정일이면 0, 지났으면 음수) */
export function daysLeft(dueAt: Date, now: Date): number {
  return Math.floor((dueAt.getTime() - now.getTime()) / DAY);
}

/** 연체 반납하면 연체한 날만큼 대출이 정지된다. */
export function suspensionUntil(returnedAt: Date, overdue: number): Date | null {
  return overdue > 0 ? addDays(returnedAt, overdue) : null;
}

/** 연장 여부를 판단하는 데 쓰는 대출 정보 */
export interface RenewableLoan {
  returnedAt: string | null;
  overdueDays: number;
  renewCount: number;
  reserved: boolean;
}

/**
 * 연장할 수 없는 까닭(연장할 수 있으면 null). 서버는 이 문구로 거절하고,
 * 화면은 같은 문구를 버튼 옆에 미리 보여 준다.
 */
export function renewBlockReason(loan: RenewableLoan): string | null {
  if (loan.returnedAt) return "이미 반납한 책입니다.";
  if (loan.overdueDays > 0) return "연체 중인 책은 연장할 수 없습니다.";
  if (loan.renewCount >= RULES.maxRenewals)
    return `연장은 ${RULES.maxRenewals}번까지 할 수 있습니다.`;
  if (loan.reserved) return "다른 이용자가 예약한 책이라 연장할 수 없습니다.";
  return null;
}

/** 배열의 i번째 값. 없으면 오류(시드·고정 목록처럼 반드시 있어야 하는 값에 쓴다). */
export function at<T>(items: readonly T[], index: number): T {
  const value = items[index];
  if (value === undefined) throw new RangeError(`${index}번째 값이 없습니다.`);
  return value;
}
