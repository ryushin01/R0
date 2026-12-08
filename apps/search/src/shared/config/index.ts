// [파일 설명] 빌드할 때 정해지는 설정 모음. Vite는 VITE_로 시작하는 환경 변수만 브라우저 코드에 넣어 주므로, 비밀값은 여기에 두면 안 됩니다(누구나 볼 수 있음).
// as const를 붙여 값이 바뀌지 않는 읽기 전용 객체로 만듭니다.
export const config = {
  // 빈 문자열("")도 "없음"으로 보려고 || undefined를 씁니다(?? 는 빈 문자열을 그대로 둠).
  apiUrl: import.meta.env.VITE_API_URL || undefined,
  // 환경 변수는 늘 문자열이라 "1"이나 "true"인지 글자로 비교합니다.
  demo: import.meta.env.VITE_DEMO_MODE === "1" || import.meta.env.VITE_DEMO_MODE === "true",
  // Sentry(오류 수집) 주소. 없으면 오류 수집을 끕니다.
  sentryDsn: import.meta.env.VITE_SENTRY_DSN || undefined,
  // 바닥글의 "사서 어드민" 링크. 따로 정하지 않으면 공개 데모 주소를 씁니다.
  adminUrl: import.meta.env.VITE_ADMIN_URL || "https://r0-admin-ryushin01.pages.dev/",
  // 바닥글의 "이용자 앱" 링크(Flutter 웹 빌드, GitHub Pages).
  appUrl: import.meta.env.VITE_APP_URL || "https://ryushin01.github.io/R0/",
  // Vite가 정해 주는 앱 기준 경로(보통 "/").
  baseUrl: import.meta.env.BASE_URL,
} as const;
