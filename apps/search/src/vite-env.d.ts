/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_DEMO_MODE?: string;
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_ADMIN_URL?: string;
  readonly VITE_APP_URL?: string;
  readonly VITE_SEARCH_URL?: string;
}
