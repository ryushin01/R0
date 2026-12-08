// [파일 설명] 빌드할 때 정해지는 설정(VITE_*). Vite가 이 값을 브라우저 코드에 그대로 넣으므로 누구나 볼 수 있어, 비밀값은 여기에 두지 않습니다.
export const config = {
  // 서버 주소. 빈 문자열이면 undefined로 바꿔 "서버 없음(데모)"으로 다룹니다.
  apiUrl: import.meta.env.VITE_API_URL || undefined,
  // 공개 데모 빌드인지("1" 또는 "true")
  demo: import.meta.env.VITE_DEMO_MODE === "1" || import.meta.env.VITE_DEMO_MODE === "true",
  // 오류 수집(Sentry) 주소. 없으면 Sentry를 내려받지 않습니다.
  sentryDsn: import.meta.env.VITE_SENTRY_DSN || undefined,
  // 바닥글·메뉴에서 연결할 검색 웹·앱 주소(따로 정하지 않으면 공개 데모 주소)
  searchUrl: import.meta.env.VITE_SEARCH_URL || "https://r0-search-ryushin01.pages.dev/",
  appUrl: import.meta.env.VITE_APP_URL || "https://ryushin01.github.io/R0/",
  // 앱이 올라간 기준 경로(Vite가 채워 줌)
  baseUrl: import.meta.env.BASE_URL,
  // as const: 값을 읽기 전용으로 고정해 실수로 바꾸지 못하게 합니다.
} as const;
