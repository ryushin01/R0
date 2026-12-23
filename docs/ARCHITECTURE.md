# 아키텍처

## 구성

pnpm workspaces + Turborepo 모노레포입니다(Node.js 24 이상, TypeScript strict).

| 위치               | 역할                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| `apps/search`      | 도서관 내부 검색 웹(React 19·Vite 8·TanStack Query·React Router). Cloudflare Pages `r0-search-ryushin01` |
| `apps/admin`       | 어드민 웹(antd 6 다크 테마·vanilla-extract, 경로별 지연 로딩). Cloudflare Pages `r0-admin-ryushin01`     |
| `apps/mobile`      | 이용자 앱(Flutter 3.47·GetX, pnpm 워크스페이스 밖). 웹 빌드는 GitHub Pages                               |
| `apps/api`         | Fastify 5 서버: core 라우터, 업로드(sharp), WebSocket(`ws`), OAuth PKCE, 메일, 푸시(FCM), YES24 호출     |
| `packages/domain`  | zod/mini 계약(API·토큰·실시간 메시지), KDC·청구기호, 이용 규칙, 서지 스냅숏                              |
| `packages/core`    | PostgreSQL·PGlite 공통 SQL 업무 로직과 경로 표. Node 전용 API 금지(브라우저에서도 돎)                    |
| `packages/demo`    | 브라우저 데모 백엔드(PGlite Web Worker + MSW)                                                            |
| `packages/web-kit` | API 클라이언트(ky)·서버 확인과 데모 대체·세션·실시간·Sentry·web-vitals                                   |
| `packages/ui`      | vanilla-extract 토큰·공통 컴포넌트·브랜드 자산·Storybook 11                                              |
| `e2e`              | Playwright(웹·좁은 화면·오프라인·시각 회귀·CSP·앱)                                                       |

## 요청 흐름

```
웹/앱 ──(VITE_API_URL이 있고 2.5초 안에 응답)──▶ apps/api ──▶ packages/core ──▶ PostgreSQL(없으면 PGlite)
  │
  └─(없거나 닿지 않음)──▶ packages/demo(MSW가 가로챔) ──▶ packages/core ──▶ 브라우저 PGlite(IndexedDB)
```

앱은 서버가 없으면 앱에 든 `assets/demo/seed.json`으로 `DemoLibraryApi`가 동작합니다. 주요 흐름(웹 시작과 데모 대체, 앱 로그인 PKCE, 반납과 예약 보관, 실시간 대화)의 순서는 [시퀀스 다이어그램](sequence-diagrams.md)에 있습니다.

## 알림과 오류 수집

- 예약 도착: core의 `onReservationReady` 훅을 API 서버가 받아 메일(`mail.ts`)과 푸시(`push.ts`)를 따로 보냅니다. 기기 목록 조회·삭제는 core(`people.listDevices`·`removeDevice`)에 있고 경로 표에는 올리지 않습니다. 브라우저 데모는 이 훅을 잇지 않아 바깥 요청이 없습니다
- 앱: `firebase_service.dart`가 한 번 초기화하고 `push_service.dart`(설치 ID 등록)와 `crash_service.dart`(오류 수집)가 함께 씁니다

## 웹 코드 구조

FSD(`app → pages → widgets → features → entities → shared`). 한 페이지에서만 쓰는 UI는 그 페이지 슬라이스에 둡니다. 경계는 `packages/config/eslint-fsd.mjs`와 Steiger가 `pnpm lint`에서 검사합니다. 서버 데이터는 TanStack Query, 응답은 zod/mini로 검증합니다.

## 오류와 오프라인

업무 오류는 `DomainError`(코드·한국어 메시지)로 던져 라우터가 HTTP 상태로 바꿉니다. 서버가 닿지 않으면 웹은 데모 백엔드로 대신하면서 `role="status"` 안내를 보입니다. 바깥 요청은 localhost 밖으로 나가지 않아도 되며 `offline` E2E가 확인합니다.

## 결정 기록

- `docs/adr/001-pglite-msw-browser-demo-backend.md`: 서버와 같은 업무 코드를 브라우저에서 돌리는 데모 백엔드
- 디자인: `docs/design.md`, 품질 검사: `docs/quality.md`, 오프라인: `docs/offline.md`
