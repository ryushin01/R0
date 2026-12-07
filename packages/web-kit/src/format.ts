// Intl 날짜 형식기는 만들 때 비용이 있어 모듈에서 한 번만 만들고, 어느 기기에서 보든 한국 시각으로 보입니다.
// 날짜·숫자 표시(한국 시각)
const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
});
const shortFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "numeric",
  day: "numeric",
});

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function formatShortDate(iso: string): string {
  return shortFormat.format(new Date(iso));
}

/** 반납 예정일까지 남은 날: D-3, D-DAY, 3일 연체 */
export function dueLabel(dueIso: string, now: Date = new Date()): string {
  // 한국 시각 기준 "며칠째 날"인지(9시간을 더해 날짜 경계를 자정 KST에 맞춤). 시각 차이가 아니라 날짜 차이로 셉니다.
  const day = (d: Date) => Math.floor((d.getTime() + 9 * 3_600_000) / 86_400_000);
  const diff = day(new Date(dueIso)) - day(now);
  if (diff > 0) return `D-${diff}`;
  if (diff === 0) return "D-DAY";
  return `${-diff}일 연체`;
}

export function pad(n: number, width = 2): string {
  return String(n).padStart(width, "0");
}
