// [파일 설명] @r0/web-kit의 입구. 검색 웹과 어드민이 함께 쓰는 서버 연결(API·데모 대체·세션·실시간)과 React 훅·측정 도구를 내보냅니다.
export { type Api, ApiError, createApi, errorMessage, searchParams } from "./api.ts";
export { type BackendInfo, type BackendMode, bootBackend, probeServer } from "./backend.ts";
export { type AppBootOptions, type BootResult, createBoot } from "./boot.ts";
export { useDocumentTitle } from "./document-title.ts";
export { dueLabel, formatDate, formatShortDate, pad } from "./format.ts";
export { collectedVitals, initMonitoring } from "./monitoring.ts";
export {
  type Backend,
  BackendProvider,
  BackendStatus,
  useApi,
  useBackend,
  useBackendInfo,
  useCurrentUser,
  useSessions,
  useToken,
} from "./react.tsx";
export { connectRealtime, type RealtimeConnection } from "./realtime.ts";
export { createSessionStore, type SessionStore, useSession } from "./session.ts";
export { streamText, type StreamTextOptions } from "./stream-text.ts";
