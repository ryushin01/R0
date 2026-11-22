// 빌드할 때 정해지는 설정(VITE_*). 비밀값은 여기에 두지 않는다.
export const config = {
  apiUrl: import.meta.env.VITE_API_URL || undefined,
  demo: import.meta.env.VITE_DEMO_MODE === "1" || import.meta.env.VITE_DEMO_MODE === "true",
  sentryDsn: import.meta.env.VITE_SENTRY_DSN || undefined,
  searchUrl: import.meta.env.VITE_SEARCH_URL || "https://r0-search-ryushin01.vercel.app/",
  appUrl: import.meta.env.VITE_APP_URL || "https://ryushin01.github.io/R0/",
  baseUrl: import.meta.env.BASE_URL,
} as const;
