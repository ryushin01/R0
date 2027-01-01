# R0 — 에이전트 작업 안내

R0(Read Zero)는 도서관 장서 관리 서비스입니다. 자세한 내용은 `README.md`, `CHANGELOG.md`, `docs/`(설계·오프라인·디자인·품질·아키텍처·시퀀스 다이어그램·API·연동·개발·런북·ADR), `DEPLOYMENT.md`, `SECURITY.md`, `ROADMAP.md`에 있습니다.

## 1. 프로젝트 개요

- 화면 축: 유저 앱(Flutter, `apps/mobile`) · 도서관 내부 검색 웹(`apps/search`) · 도서관 어드민 웹(`apps/admin`)
- 공개 데모: 검색 https://r0-search-ryushin01.pages.dev/ · 어드민 https://r0-admin-ryushin01.pages.dev/ · 앱 https://ryushin01.github.io/R0/ · Storybook `/storybook/`(검색 웹)
- 실제 서지 정보는 Open Library(도서)·MusicBrainz(음반, 모두 CC0) 스냅숏과 YES24 큐레이션, YES24 Open API 키(`YES24_API_KEY`)가 있으면 서버가 YES24 검색을 씁니다(알라딘 Open API는 2026-10-30 종료). 키가 없거나 닿지 않으면 스냅숏입니다. 이용자 데이터는 모두 가상입니다.

## 2. 기술 스택과 구조

- pnpm workspaces + Turborepo, Node.js 24 이상(`.node-version`), TypeScript 6.0 strict(typescript-eslint 지원 범위라 7로 올리지 않음), ESLint 9
- `packages/domain`: zod/mini 계약(API·토큰·실시간 메시지), KDC·청구기호, 이용 규칙(`RULES`), 서지 스냅숏(`pnpm snapshot:books`, 장서 확대 `snapshot:expansion`: 도서 Open Library→YES24, 음반 MusicBrainz CC0). 검색 조건에 분야(장르) `category`와 패싯 `facets.categories`
- `packages/core`: PostgreSQL·PGlite 공통 SQL 업무 로직과 경로 표(`createRouter`). 서버와 브라우저 데모가 같은 코드를 쓰므로 Node 전용 API 금지(Web Crypto, jose)
- `apps/api`: Fastify 5(core 라우터 + 업로드 sharp·S3 호환/로컬, WebSocket `ws`, 앱 로그인 `/oauth/authorize` PKCE, nodemailer, YES24 호출 ky, 예약 도착 푸시는 `src/push.ts`가 FCM HTTP v1을 jose 서명으로 직접 부름 — `firebase-admin`을 쓰지 않음). `node src/server.ts`로 빌드 없이 실행
- RSS: 검색 웹 `/feed.xml`은 빌드할 때 `apps/search/feed-plugin.ts`가 만드는 정적 파일입니다(서버 없음). 소식 원본 `demoNotices`와 `buildRss`·`libraryFeedItems`는 `packages/domain/src/feed.ts`에 있고 시드와 공유합니다. `apps/search/public/_headers`의 `/feed.xml` `application/rss+xml` 헤더와 SPA 경로(Pages 기본 동작, `public/404.html`·`_redirects`를 두지 않음)를 바꾸면 `apps/search/feed-plugin.test.ts`가 알려 줍니다
- 스트리밍: 어드민 대화의 데모 이용자 답은 `streamText`(`packages/web-kit/src/stream-text.ts`, `async function*`)로 조금씩 나타납니다. `useStreamedText`는 "동작 줄이기"면 전체를 바로 보이고, 스크린리더에는 전체 글을 한 번만 읽히게(`aria-hidden` + 화면 밖 글) 합니다
- `packages/demo`: 브라우저 데모 백엔드(PGlite를 Web Worker에서, MSW가 HTTP·WebSocket을 가로챔). `packages/web-kit`: API 클라이언트(ky)·서버 확인과 데모 대체·세션·실시간·Sentry/web-vitals. `packages/ui`: vanilla-extract 토큰·공통 컴포넌트·브랜드 자산·Storybook
- 웹 앱은 React 19 + Vite 8 + TanStack Query + React Router, FSD(`app → pages → widgets → features → entities → shared`). 한 페이지에서만 쓰는 UI는 그 페이지 슬라이스에 둡니다. 경계는 `packages/config/eslint-fsd.mjs`와 Steiger가 `pnpm lint`에서 검사
- `apps/mobile`: Flutter 3.47(pnpm 워크스페이스 밖). GetX(상태·이동), dio·web_socket_channel(서버), 앱에 든 데모 시드(`assets/demo/seed.json`, `pnpm --filter @r0/core export:mobile-seed`로 다시 만듦)로 도는 `DemoLibraryApi`, 로그인은 flutter_web_auth_2 + PKCE(서버 `/oauth/authorize`), 토큰은 flutter_secure_storage, 푸시(firebase_messaging, 서버에는 Firebase 설치 ID를 등록)와 오류 수집(firebase_crashlytics, 안드로이드·iOS 배포 빌드만)은 `--dart-define R0_FIREBASE_*`가 모두 있을 때만. 초기화는 `lib/services/firebase_service.dart` 한곳. `google-services.json` 없이 쓰므로 Crashlytics Gradle 플러그인(build ID)을 빼면 앱이 시작할 때 죽습니다. 글꼴은 `assets/fonts`, 웹 빌드는 대체 글꼴을 바깥에서 받지 않게 `web/flutter_bootstrap.js`에서 막습니다
- 어드민은 antd 6(다크 테마, `app/shell/theme.ts`)과 vanilla-extract를 함께 쓰고 페이지를 경로별 지연 로딩합니다. antd `List`는 지원 종료 예정이라 `shared/ui/SimpleList`를 씁니다
- 디자인은 stanza27.com(사용 허락 받음)의 연출을 따릅니다: 별 배경·행성 지평선, 넓은 자간 대문자 제목과 CRT 번짐(SVG 필터), LOG 머리글·빗금 막대, 모서리 꺾쇠 HUD 버튼. 글꼴은 검색 웹 Signika+카카오 작은글씨(+Pretendard), 어드민 Overpass+Stylish(+Pretendard), 앱 Varela Round+Pretendard(저장소에 포함, 오프라인 가능). 자세히는 `docs/design.md`
- 로고는 `packages/ui/brand/logo-original.jpg`(Magnific/Freepik 무료 벡터, 저작자 표기 필요). 파생 자산은 `pnpm brand`로 다시 만듭니다

## 3. 설치·개발 명령

- `pnpm install` → `pnpm dev`(API 4000·검색 5173·어드민 5174). `.env` 없이 데모 데이터로 뜹니다
- 웹만 띄우면(`pnpm dev:search`) 서버가 없으므로 브라우저 안 데모 백엔드로 동작합니다. 서버와 붙이려면 웹에 `VITE_API_URL=http://127.0.0.1:4000`
- 환경 변수 이름: `apps/api/.env.example`(푸시는 `FCM_PROJECT_ID`·`FCM_CLIENT_EMAIL`·`FCM_PRIVATE_KEY`), `apps/search/.env.example`, `apps/admin/.env.example`
- 앱: `cd apps/mobile && flutter pub get && flutter run -d chrome --dart-define=R0_DEMO=true`(서버와 붙이려면 `--dart-define=R0_API_URL=…`)
- 그 밖에: `pnpm snapshot:books`(네트워크), `pnpm brand`(로고·파비콘·OG), `pnpm --filter @r0/ui storybook`

## 4. 검사·테스트 명령

| 명령                                   | 내용                                                                                                              |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `pnpm lint` / `pnpm format:check`      | ESLint(경고 0, jsx-a11y recommended)·Steiger / Prettier                                                           |
| `pnpm typecheck` / `pnpm test`         | tsc / Vitest(core는 PGlite로 업무 흐름, 웹은 Testing Library)                                                     |
| `pnpm test:stories`                    | 모든 스토리를 Chromium에서 그리고 axe 검사                                                                        |
| `pnpm build` / `pnpm size`             | 빌드(검색 웹은 Storybook을 `dist/storybook`에) / 번들 크기 예산                                                   |
| `pnpm lhci`                            | Lighthouse(먼저 `VITE_DEMO_MODE=1 pnpm build`)                                                                    |
| `pnpm e2e`                             | Playwright(axe·키보드·좁은 화면·CSP·오프라인, 데모·대체 빌드를 띄움). 포트가 겹치면 `E2E_PORT_BASE=4120 pnpm e2e` |
| `flutter analyze` / `flutter test`     | 앱(`apps/mobile`): 엄격 분석, 데모 API·위젯·접근성 기준(조작 크기·대비)                                           |
| `pnpm check [단계]`                    | CI와 같은 검사 한 번에(static·build·e2e·lighthouse·flutter, `docs/quality.md`)                                    |
| `pnpm coverage`                        | 커버리지 측정과 표(로직 계층 80%, 그 밖은 기준선 `coverage-baseline.json`)                                        |
| `pnpm visual:docker` / `visual:update` | 시각 회귀 비교 / 기준 이미지 다시 만들기(Linux Docker, 기준은 CI와 같은 환경)                                     |
| `pnpm bench:api`                       | API 부하(autocannon, 로컬 PGlite만. 운영 서버·DB 금지)                                                            |
| `pnpm screenshots`                     | README 스크린샷(`docs/screenshots`) 다시 찍기                                                                     |

- 커밋 전: husky가 `lint-staged`(`lint-staged.config.mjs`)로 바뀐 파일에 Prettier·ESLint(--fix)를 돌립니다(`pnpm install`의 `prepare`가 설치, `--no-verify` 금지). 훅은 그 전에 gitleaks로 커밋할 변경에 비밀값이 있는지 보고(설치돼 있을 때만, `brew install gitleaks`), CI는 커밋 기록 전체를 봅니다.
- 앱 E2E(`mobile` 프로젝트)는 `apps/mobile/build/web`이 있으면 바깥 네트워크를 막고 휴대폰 크기로 검사합니다(`flutter build web --base-href /R0/ --dart-define=R0_DEMO=true --no-web-resources-cdn`)
- CI(`.github/workflows/ci.yml`): 작업마다 `pnpm check <단계>`를 부릅니다. static / build(Playwright 컨테이너, dist를 E2E·Lighthouse가 다시 씀) / e2e 세 조각 / lighthouse / flutter. 바뀐 경로로 웹·앱 작업을 고릅니다. `static`은 늘 돌고, 웹이 바뀌지 않았으면(문서·앱만) `pnpm check light`(Prettier·버전 동기화)만 봅니다. 필수 검사 `check`는 맨 끝 집계 작업으로, 앞 작업이 하나라도 실패·취소되면 실패합니다(건너뛴 작업은 통과). 실패할 때만 리포트·차이 이미지를 올립니다(7일)
- 오프라인: `offline` 프로젝트가 localhost 밖 요청을 모두 막고 화면이 뜨는지, 서버 주소가 닿지 않는 빌드(기본 4183, 포트는 `e2e/ports.ts`)가 대체 안내(`role="status"`)와 함께 동작하는지 봅니다. 외부 의존을 늘리면 대체 방식도 함께 둡니다(`docs/offline.md`)
- 예산: 검색 웹 첫 JS 160 kB·CSS 30 kB, 어드민 첫 JS 70 kB(brotli). Lighthouse 성능 0.9·접근성 1·권장 0.9·SEO 0.9(어드민 SEO 제외)
- 테스트 원칙(Testing Library): 사용자가 보는 동작을 역할·이름(`getByRole`)으로 검사. 버그를 고치면 먼저 실패하는 테스트를 넣습니다

## 5. 코드 스타일

- Prettier(너비 100). typescript-eslint strict + simple-import-sort, `as`(`as const` 제외)·`any`·non-null 단언·`@ts-ignore`·`eslint-disable` 금지
- 외부 입력(HTTP 본문·쿼리, DB 행, YES24·Open Library 응답, WebSocket 메시지, 저장소의 세션)은 zod/mini로 검증
- 접근성(WCAG 2.2·KWCAG 2.2): 네이티브 요소, 대비 4.5:1, `:focus-visible`, 조작 크기 24px 이상(주요 버튼 44px), 입력 오류는 `aria-invalid`·`aria-describedby`와 초점 이동, 바뀌는 안내는 `role="status"`, 본문 바로가기·페이지별 제목
- 화면 문구·오류·주석·문서는 한국어로 씁니다

## 6. Git·PR

- GitHub Flow. `main`에 직접 커밋·푸시하지 않고 `feat/…` 등 브랜치 → PR → 검사 통과 → squash 병합
- 커밋: Conventional Commits `<타입>: <한국어 요약>`. 작성자 `ryushin0 <141554987+ryushin01@users.noreply.github.com>`, 백엔드가 있는 저장소라 본문 끝에 `Co-Authored-By: <실제로 작업한 모델> <noreply@anthropic.com>`(모델 이름은 고정하지 않고 그 커밋을 만든 모델로 적음, 예: `Claude Fable 5.2`) 한 줄만 넣습니다. GitHub Actions가 커밋하면 작성자를 ryushin01로, Dependabot PR은 같은 변경을 ryushin01 커밋으로 다시 만듭니다
- 버전: SemVer. 변경은 `CHANGELOG.md`의 `[Unreleased]`(추가·바뀜·수정·제거)에 모았다가 릴리스 PR에서 버전을 붙입니다. 버전을 올린 PR 제목만 `(x.y.z)`를 붙입니다

## 7. 배포·릴리스

- Cloudflare Pages 프로젝트 `r0-search-ryushin01`(`apps/search`)·`r0-admin-ryushin01`(`apps/admin`), 2026-12-06 Vercel에서 옮김. `.github/workflows/deploy.yml`이 main 푸시 때 `VITE_DEMO_MODE=1`로 두 앱을 빌드해 `wrangler pages deploy`로 올립니다(시크릿 `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`). 보안 헤더는 앱마다 `public/_headers`, SPA 경로는 Pages 기본 동작입니다
- 앱 웹 빌드는 `.github/workflows/pages.yml`이 main에서 `apps/mobile`이 바뀌면 GitHub Pages(https://ryushin01.github.io/R0/)로 올립니다(데모 모드, CanvasKit 포함)
- **서버·DB(서버 폴더 `apps/api/`, 마이그레이션 `packages/core/src/migrations.ts`)를 바꾸는 PR은 배포 전 대표 승인 대상입니다.** 서버는 켜질 때 마이그레이션을 스스로 적용합니다. 절차와 되돌리는 방법은 [`DEPLOYMENT.md`](DEPLOYMENT.md#서버db-변경)
- 릴리스: 병합 뒤 태그·GitHub 릴리스 `vX.Y.Z`(대상은 병합 커밋 전체 SHA, 본문은 CHANGELOG 해당 절) → `bash ~/Documents/Archive/Backup/backup.sh` → 보관함 `01_Projects/R0/R0 v1.0.0 고도화 계획.md`에 기록

## 8. 보안·주의사항

- 비밀값·`.env`를 커밋하지 않고 `VITE_*`에 비밀값을 넣지 않습니다. 데모 토큰 비밀값(`packages/demo`)은 브라우저 안에서만 쓰는 공개 값이라 서버에 쓰지 않습니다
- Firebase 서비스 계정 키(`FCM_PRIVATE_KEY`)는 API 서버에만 둡니다. 키 JSON·`google-services.json`·`GoogleService-Info.plist`를 커밋하지 않고, 앱에서 이용자 식별자를 오류 수집에 보내지 않습니다(`SECURITY.md`)
- `R0_DEMO`는 데모 계정(공개 비밀번호)으로 로그인하게 하므로 운영 서버에 켜지 않습니다. 시드는 PGlite이거나 `R0_DEMO`일 때만 넣습니다
- 표지 그림은 저장소에 넣지 않습니다(재배포가 허락된 표지가 없음, `docs/offline.md`). YES24 표지는 출처 표기·상품 링크와 함께 링크만 하고, 없거나 받지 못하면 책마다 다른 생성 표지(`coverDesign`, 웹·앱 같은 계산)
- 먼저 묻기: 새 런타임 의존성, 빌드·배포 설정(`public/_headers`, 워크플로), DB 스키마 마이그레이션

## 9. 공통 규칙

규칙은 3계층입니다. 1층 전역(`~/.claude/CLAUDE.md`, OpenCode는 `~/.config/opencode/AGENTS.md`로 같은 파일) → 2층 ryushin01 공통(`~/Documents/GitHub/CLAUDE.md`, Claude Code만 읽음) → 3층 이 파일. 충돌하면 이 파일이 우선합니다. 2층을 읽지 못하는 도구를 위해 핵심을 요약합니다.

- 답변·커밋·PR·문서는 한국어로 씁니다. 허락을 묻지 않고 끝까지 진행한 뒤 결과를 한 번에 보고합니다(비용·새 비밀값·디자인 결정·되돌리기 어려운 일은 먼저 보고)
- 사용자의 진행 중인 작업을 보호합니다(커밋하지 않은 변경이 있으면 `git worktree add`)
- 기여자는 ryushin01만 남깁니다(6절)
- Actions가 막히면 이 Mac에서 `VITE_DEMO_MODE=1 pnpm --filter @r0/search build` 뒤 `npx wrangler pages deploy apps/search/dist --project-name r0-search-ryushin01 --branch main`(어드민도 같은 방식)으로 올립니다
- 공개 데모에 실제 DB 접속 정보·유료 키·`.env` 값을 넣지 않고, 데모 모드가 꺼지면 원래 동작이 그대로여야 합니다
- CI·배포·릴리스 상태는 명령 결과로 확인한 것만 말합니다. 다른 세션 공지는 ryushin01 그룹에만 보냅니다

## 10. 결정·WBS

- 질문·답·결정 전문은 [`docs/DECISIONS.md`](docs/DECISIONS.md)에 남기고, 핵심 결정만 아래에 한 줄로 더합니다.
- 작업 분해는 파트별 [`docs/wbs/`](docs/wbs/README.md)에 씁니다.

### 결정

- 2026-12-23: Firebase는 FCM·Crashlytics만 씁니다(인증·DB·저장소는 그대로). 서버 발송은 `firebase-admin` 대신 `jose`와 FCM HTTP v1 (`docs/DECISIONS.md`)
