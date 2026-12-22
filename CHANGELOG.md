# 변경 기록

이 프로젝트의 변경은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/) 형식을 따르고, 버전은 [Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다.

## [Unreleased]

## [1.5.3] - 2026-12-23

### 바뀜

- Storybook: Dependabot #57·#58·#59·#61·#63(`storybook`·`@storybook/react-vite`·`addon-docs`·`addon-a11y`·`addon-vitest` 10.6.10 → 11)을 한 번에 ryushin01 커밋으로 다시 만들어 넣음(설치된 버전 11.0.7). 하나씩 올리면 애드온과 본체 버전이 어긋나 빌드가 실패함. 설정·스토리는 그대로이고 11에서 없어진 API(`useThemeParameters`, `setProjectAnnotations`, `storySort` 등)는 쓰지 않음. Docs의 Code 패널이 기본으로 보이게 됨(11의 기본값)
- Dependabot: ESLint·`@eslint/js` 메이저 갱신을 제안받지 않게 함. ESLint 10은 `eslint-plugin-jsx-a11y`(6.10.2, 피어 `^9`까지)가 아직 지원하지 않아 9에 둠(#60은 닫음)
- README 기술 표·ARCHITECTURE의 Storybook 버전을 11로 고침
- 앱 버전을 1.5.2에서 1.5.3으로 올림(`pubspec.yaml`, 정보 화면). 앱 동작은 그대로

## [1.5.2] - 2026-12-23

### 바뀜

- 의존성: Dependabot 마이너·패치 묶음 18건(#56)을 ryushin01 커밋으로 다시 만들어 넣음. vite 8.4.5, fastify 5.12.10, @fastify/multipart 10.1.10, ws 8.23.4, @aws-sdk/client-s3 3.1194.0, antd 6.7.4, react-router 8.5.5, @tanstack/react-query 5.108.9, @sentry/react 11.29.0, msw 3.0.13, typescript-eslint 8.76.0, @lhci/cli 0.18.0, @playwright/test·playwright 1.66.1, prettier 3.10.3, turbo 2.11.17, @types/react 19.3.4(설치할 때 범위 안의 최신 수 버전으로 풀린 것은 그 버전으로 적음)
- 의존성: jsdom은 31.2.0에 그대로 둠. #56의 31.3.0에서는 Vitest 5.1.2가 Blob을 읽지 못해 업로드 요청 테스트가 실패함(1.4.2와 같은 원인)
- 의존성: API의 `@fastify/static`을 11.0.0으로 올림(#62). 11은 점(.)으로 시작하는 파일을 기본으로 내려주지 않음(`dotfiles: 'ignore'`). R0은 로컬 업로드 폴더(`/uploads/`)에만 쓰고 저장 이름에 점 파일이 없어 동작은 같음
- CI: Playwright 공식 이미지를 1.66.1로 맞춤
- Dependabot: `@types/node`는 런타임(Node.js 24, `.node-version`)과 맞춰 두므로 메이저 갱신을 제안받지 않게 함(#64는 닫음)
- 앱 버전을 1.5.1에서 1.5.2로 올림(`pubspec.yaml`, 정보 화면). 앱 동작은 그대로

## [1.5.1] - 2026-12-22

### 수정

- 검색 웹·어드민 오프닝 화면: 준비 문구("서가를 불러오는 중", "사서 콘솔을 준비하는 중")의 깜빡임이 가장 흐린 순간에 글자 대비가 2.0~2.2:1까지 떨어져 Lighthouse 접근성 점수가 0.91로 나오던 것을 고침. 깜빡임은 그대로 두고 최저 불투명도만 0.35에서 0.66으로 올림. 글자색 `rgba(198,245,255,0.75)`에 0.66을 곱해도 바탕(#05080b) 4.62:1, 행성 안쪽(#020304) 4.59:1, 그라데이션 가장 밝은 곳(#10161d) 4.61:1, 거기에 주사선이 겹친 곳 4.53:1로 모두 4.5:1을 넘는 가장 작은 값임(0.65면 4.43:1). 색·글꼴·배치는 그대로
- UI 테스트: 가장 흐린 순간의 대비를 배경마다 계산해 4.5:1을 넘는지, 그 값이 기준을 넘는 가장 작은 값인지 검사(`packages/ui/src/ui.test.tsx`, 값은 `components/opening-pulse.ts`)

### 바뀜

- 앱 버전을 1.5.0에서 1.5.1로 올림(`pubspec.yaml`, 정보 화면). 앱 동작은 그대로

## [1.5.0] - 2026-12-22

### 추가

- 앱: **당겨서 새로 고침**을 데이터 화면 전부에 넣음. 피드·내 서재(이미 있던 화면)에 더해 검색(지금 조건으로 첫 쪽부터)·대화·책 상세에서 맨 위에서 아래로 당기면 다시 불러옴. 목록이 짧아도 당겨짐(`AlwaysScrollableScrollPhysics`). 앱에 든 데모 데이터·오프라인 대체에서도 같게 동작함
- 앱: 당김 제스처를 쓸 수 없는 키보드·스크린리더를 위해 다섯 화면에 **새로 고침** 버튼(48px)을 둠. 누르면 당겼을 때와 같은 진행 표시가 나옴. 시작("새로 고치는 중")과 끝("새로 고쳤습니다", 실패하면 오류 문구)을 스크린리더에 알림(공통 위젯 `lib/ui/widgets/refreshable.dart`)
- 앱 테스트: 화면마다 당김·버튼이 다시 불러오기를 부르는지, 알림·진행 표시·실패 안내가 나오는지(`test/refresh_test.dart`). 앱 E2E에 터치 당김·버튼 검사

### 바뀜

- 앱 버전을 1.3.15에서 1.5.0으로 올림(`pubspec.yaml`, 정보 화면)
- README 앱 스크린샷(피드·검색·내 서재)을 새로 고침 버튼이 보이게 다시 찍음

## [1.4.2] - 2026-12-15

### 바뀜

- 의존성: Dependabot 마이너·패치 묶음 42건(#48)을 ryushin01 커밋으로 다시 만들어 넣음. vite 8.4.2, vitest·@vitest/* 5.1.2, storybook·@storybook/* 10.6.10, @playwright/test·playwright 1.66.0, @electric-sql/pglite 0.6.3, @sentry/react 11.26.0, typescript-eslint 8.75.0, antd 6.7.3, react-router 8.5.4 등
- CI: Playwright 공식 이미지를 1.66.0으로 맞춤(#48은 1.65.1 이미지 안에서 1.66.0 브라우저를 찾지 못해 실패)

### 수정

- 어드민 첫 화면: Vite 8.4(Rolldown 1.4)의 중복 동적 로드 피하기가 지연 로딩하던 antd 공용 조각을 첫 화면에 합쳐 첫 화면 JS가 40 kB → 225 kB(brotli)로 커지던 것을 그 최적화만 꺼서 31.8 kB로 되돌림(`apps/admin/vite.config.ts`)
- E2E: Vite 8.4의 preview 잠금(한 앱에 preview 하나) 때문에 검색 웹 데모·대체 빌드 서버가 함께 뜨지 않던 것을 `--bypass-lock`으로 고침
- 단위 테스트: jsdom 31.3.0에서 Vitest 5.1.2가 Blob을 읽지 못해 업로드 요청 테스트가 실패하므로 잠금 파일의 jsdom을 #48과 같은 31.2.0으로 맞춤

## [1.4.1] - 2026-12-14

### 수정

- 보안: 간접 의존성 `css-what`을 6.2.2에서 8.1.0으로 올림(Dependabot 경고 3건, 선택자 파서). 6.x에는 패치판이 없어 `pnpm-workspace.yaml`의 `overrides`로 고정함. `@vanilla-extract/css`가 빌드할 때 선택자를 확인하는 `parse()`에만 쓰여 앱 묶음에는 들어가지 않음

## [1.4.0] - 2026-12-14

### 추가

- 검색 웹: 책 상세의 **청구기호 쪽지 인쇄**. 서가에 있는 책이면 제목·저자·청구기호·위치만 담은 쪽지(80mm)를 인쇄함. 인쇄 창이 떠 있는 동안에만 `html[data-print="slip"]`로 쪽지 말고는 숨기므로 평소의 페이지 인쇄는 그대로임. 데모·오프라인에서도 됨
- 검색 웹: 필터를 건 검색이 0권이면 검색어는 두고 필터만 지우는 "필터 지우고 다시 찾기" 링크
- E2E: 로컬 서버 포트를 `E2E_PORT_BASE`로 옮길 수 있음(`e2e/ports.ts`, 기본값은 전과 같은 4173~4192)

### 수정

- 검색 웹: 주소의 쪽 번호가 마지막 쪽을 넘으면(`?page=99`) 결과가 있는데도 "조건에 맞는 책이 없습니다"가 나오던 것. 몇 쪽까지 있는지 알리고 마지막 쪽으로 가는 링크를 보임. 고치기 전에 실패하는 테스트를 먼저 넣음

### 바뀜

- React 19: `useContext` 두 곳(`useBackend`, `useRealtime`)을 `use`로 바꿈
- 참조가 없는 의존성 제거: 어드민 `@vanilla-extract/dynamic`, 검색 웹 `zod`, web-kit `@tanstack/react-query`(번들에 들어가지 않던 선언). 참조가 없는 재내보내기(`pad`·`dueLabel`·`formatShortDate`·`ApiError`·`BackendProvider`·`Backend`)도 앱의 `shared` 창구에서 뺌
- ROADMAP을 지금 버전에 맞춤

## [1.3.16] - 2026-12-14

### 수정

- 어드민: 가운뎃점(·)이 보이지 않아 "대출·반납 데스크"가 "대출반납 데스크"로 보이던 것. Overpass의 가운뎃점은 폭이 0인 글리프이고 Stylish에는 이 글자가 없어, 이 글자만 Pretendard로 그리는 글꼴(`unicode-range: U+00B7`)을 목록 맨 앞에 둠. 글자 폭을 재는 E2E를 더하고 README 어드민 스크린샷 4장을 다시 찍음
- 앱 정보 화면의 버전이 `pubspec.yaml`(1.3.15)과 달리 1.3.3으로 남아 `pnpm test`가 실패하던 것
- CI: 문서·앱만 바뀐 PR에서 필수 검사 `check`가 통째로 건너뛰어 Prettier 형식과 버전 동기화 어긋남을 놓치던 것. 늘 돌리고, 웹이 바뀌지 않았으면 `pnpm check light`(형식·버전 동기화)만 봄. `--affected`로 돌 때도 버전 동기화 테스트는 따로 돌림
- 앱 정보 화면의 버전이 `pubspec.yaml`(1.3.3)과 달리 1.3.2로 보이던 것. 둘이 어긋나면 버전 동기화 테스트가 실패하게 함

### 추가

- README 스크린샷 촬영 스크립트 `pnpm screenshots`(`e2e/tests/readme.screenshots.ts`): 로컬 데모 빌드로 웹 8장(1440×900)과 앱 4장(390×844 배율 2)을 `docs/screenshots`에 다시 찍음. `pnpm e2e`에는 끼지 않음

### 바뀜

- 실행 코드 199개 파일(검색 웹·어드민·API·공통 패키지 6개·앱)에 한국어 설명 주석을 더함. 파일 머리말(`[파일 설명]`)과, 왜 그렇게 하는지·쓰인 문법과 웹 API를 알아야 이해되는 줄에만 줄별 설명을 달고 뻔한 줄은 비워 둠. 공통 패키지와 앱은 원래 있던 주석을 그대로 두고 더하기만 함. 테스트·스토리·스크립트·설정과 데이터 파일(스냅숏 JSON·시드 원본)은 제외. 주석을 뺀 코드는 전과 같음(TypeScript 변환 결과·Dart 코드 줄 비교로 확인)

## [1.3.15] - 2026-12-08

디자인과 오프라인 동작은 그대로 두고 React 19 문법으로 다듬고, 겹치던 코드를 모으고, 버그를 고쳤습니다.

### 추가

- 검색 결과에서 책 상세로 옮겨 갈 때 작은 표지가 큰 표지로 이어지는 화면 전환(React `<ViewTransition>`, 지원하지 않는 브라우저는 그냥 바뀜, "동작 줄이기"면 끔). 검색 결과에 포인터·초점이 닿으면 상세 정보를 미리 받아 두어 바로 열림

### 변경

- 앱 준비를 `use()` + `Suspense`로 바꿈(두 앱의 effect·상태 제거). 준비 함수는 `@r0/web-kit`의 `createBoot`, 오프닝 화면은 `@r0/ui`의 `Opening` 하나로 모음
- 두 앱에 같은 코드로 있던 날짜 형식·페이지 제목·백엔드 훅(`useApi`·`useCurrentUser` 등)을 `@r0/web-kit`으로, 서버 오류 문구 꺼내기 21곳을 `errorMessage`로 모음
- 연장할 수 없는 까닭을 `@r0/domain`의 `renewBlockReason` 하나로 모아 서버·검색 웹·어드민이 같은 규칙과 문구를 씀(앱도 같은 문구)
- 어드민 실시간 연결: `useEffectEvent`로 이벤트 처리를 effect에서 떼고 Provider 값을 `useMemo`로 고정해, 화면을 옮길 때마다 대화 구독이 풀렸다 다시 붙던 것을 없앰
- 첫 화면 장면(`Scene`)의 화면 진입 감시를 React 19 ref 정리 함수로 바꾸고, 한 번 보이면 감시를 멈춤
- 앱: 내 서재 불러오기를 Dart 3 레코드 `.wait`로 바꿔 `as` 형 변환 3개를 없애고, 오류 문구를 `errorText`로 모음
- 어드민 첫 화면 JS 44.82 → 40.39 kB(brotli)

### 수정

- 보안: 앱 로그인 화면(`POST /oauth/authorize`)에 횟수 제한이 없어 `/api/auth`의 1분 20번 제한을 우회해 비밀번호(숫자 4~6자리)를 무차별 대입할 수 있던 것
- 어드민: 보호된 화면에서 로그인으로 넘어가면 로그인한 뒤 원래 화면(주소의 검색 조건 포함)으로 돌아가지 않고 늘 대시보드로 가던 것
- 어드민: 링크 안에 버튼을 넣어(`<Link><Button>`) Tab이 두 번 멈추던 곳 3곳을 버튼 모양 링크(`ButtonLink`) 하나로
- 검색 웹: 출판 연도 오류가 나도 초점이 고칠 칸으로 옮겨 가지 않던 것
- 앱: 검색 조건을 빠르게 바꾸면 늦게 도착한 이전 결과가 최신 결과를 덮어쓰던 것, 다음 쪽을 받는 중에 또 부르면 같은 쪽이 두 번 붙던 것
- 어드민: 소식 지우기에 실패해도 아무 안내가 없던 것, 데스크 처리 기록의 키가 같은 밀리초에 겹칠 수 있던 것, 다른 화면의 링크로 검색어가 바뀌어도 이용자·장서 검색칸이 옛 값을 보이던 것
- 서버 실시간 허브가 마지막 연결이 끊긴 이용자의 빈 묶음을 지우지 않던 것, 데모 업로드가 그림 메모리(`ImageBitmap`)를 풀지 않던 것

## [1.3.14] - 2026-12-07

### 변경

- 검색 웹 한글 글꼴을 카카오 작은글씨(Kakao Corp, 눈누, SIL OFL 1.1)로 바꿈. 영문·숫자 Signika는 그대로이고 그 밖의 한글은 Pretendard로 이어짐. 원본 파일(400·700, WOFF2 약 295·290 kB)을 `packages/ui/src/fonts/files`에 두고 한글 글자에만(`unicode-range`) 씀. 수정 가능 여부를 원본 라이선스로 확정하지 못해 서브셋 없이 통파일을 씀

## [1.3.13] - 2026-12-06

### 변경

- 화면별 글꼴 적용(모두 저장소에 들어 있어 오프라인에서도 보임)
  - 검색 웹: 영문·숫자 Signika(`@fontsource-variable/signika`), 한글은 Pretendard 그대로
  - 어드민: 영문·숫자 Overpass(`@fontsource-variable/overpass`), 한글 Stylish(`@fontsource/stylish`, 그 밖 글자는 Pretendard)
  - 앱(Flutter, 1.3.2+5): 영문·숫자 Varela Round(OFL), 한글은 Pretendard 그대로
  - `@r0/ui`의 `fonts`를 `fonts/search`·`fonts/admin`으로 나누고, 글꼴 토큰(`vars.font.*`)은 화면이 정하는 `--r0-font-body`·`--r0-font-display`를 가리킴. 평창체·마포금빛나루(눈누, 복제·배포 금지 표기)는 라이선스상 적용하지 않고 보류함
  - E2E 오프라인 글꼴 검사를 화면별 영문 글꼴로 바꿈
  - Exo 2·Cabin은 화면에서 빼고, OG 이미지 생성(`pnpm --filter @r0/ui og`)이 로고 글자에 쓰므로 (Pretendard도 함께) 개발 의존성으로 남김. 앱의 옛 Exo 2·Cabin 파일은 지움

## [1.3.12] - 2026-12-06

### 변경

- 보안: 오버라이드로 minimatch 11.0.10(공유 패턴 캐시의 프로토타입 키 우회, 2026-12-05 경고)으로 올림(개발 도구 경로)

## [1.3.11] - 2026-12-06

### 변경

- 검색·어드민 웹 운영 배포를 Vercel에서 Cloudflare Pages로 옮김. Vercel 팀이 무료 사용량을 넘겨 모든 프로젝트가 멈췄기 때문(2027-01-05까지). 화면과 기능은 그대로
  - 새 주소: 검색 https://r0-search-ryushin01.pages.dev/ · 어드민 https://r0-admin-ryushin01.pages.dev/ · Storybook `/storybook/`(검색 웹). 앱(Flutter)의 기본 주소, 두 웹이 서로 가리키는 주소, OG·RSS 주소, 문서를 모두 바꿈
  - 배포: `.github/workflows/deploy.yml`이 `main` 푸시 때 `VITE_DEMO_MODE=1`로 두 앱을 빌드해 `wrangler pages deploy`로 올림
  - 보안 헤더(CSP·HSTS·Permissions-Policy 등)·`/feed.xml` RSS 형식·`/assets/` 캐시를 앱마다 `public/_headers`로 옮김. SPA 경로는 Pages 기본 동작(루트에 `404.html`이 없으면 `index.html`)이라 실제 파일이 먼저 나감
  - E2E 정적 서버(`e2e/serve-static.mjs`)와 RSS 시험이 `vercel.json` 대신 `public/_headers`를 읽음

### 제거

- `apps/search/vercel.json`·`apps/admin/vercel.json`

## [1.3.10] - 2026-12-05

### 수정

- 루트 `package.json`(1.3.8)·`e2e`(1.3.7)의 `version`이 앱·패키지(1.3.9)와 어긋나던 것을 모두 1.3.10으로 맞춤
- 루트·앱·패키지 `version`과 README 버전 배지가 같은지 검사하는 테스트(`packages/domain/src/version-sync.test.ts`) 추가. 이전에는 버전 일치를 보는 검사가 없어 어긋남을 잡지 못함

## [1.3.9] - 2026-12-05

개발 도구와 문서만 바뀝니다. 화면·API·스키마는 바뀌지 않습니다.

### 추가

- 커밋 전 검사: husky + lint-staged(`lint-staged.config.mjs`). 바뀐 파일에 Prettier, TS·JS 파일에는 소속 패키지의 ESLint(`--fix`, 경고 0)를 돌림. `prepare`로 설치하며 CI·`.git`이 없는 곳에서도 실패하지 않음
- 문서: `SECURITY.md`, `ROADMAP.md`, `DEPLOYMENT.md`, `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/INTEGRATION.md`, `docs/DEVELOPMENT.md`, `docs/RUNBOOK.md`, `docs/adr/001-pglite-msw-browser-demo-backend.md`, `.github/PULL_REQUEST_TEMPLATE.md`
- README에 CI 배지(`?branch=main`)

### 바뀜

- `AGENTS.md`의 문서 안내와 커밋 전 검사 설명

### 건너뜀

- Stylelint: 스타일이 모두 vanilla-extract(`*.css.ts`)라 순수 CSS·SCSS·Vue 스타일 파일이 없어 해당 없음

## [1.3.8] - 2026-12-05

CI 설정만 바뀝니다. 화면·API·스키마는 바뀌지 않습니다.

### 수정

- main CI의 Lighthouse가 실행 한 번의 성능 점수 0.79로 가끔 실패하던 것을 고침. 공유 실행기의 측정 흔들림이라 검색 웹·어드민 모두 `numberOfRuns`를 3으로 올려 가장 좋은 실행 기준(lhci 기본 `optimistic`)으로 판정하고, 기준 점수(성능 0.9)는 그대로 둠

## [1.3.7] - 2026-12-05

개발 도구의 의존성만 바뀝니다. 화면·API·스키마는 바뀌지 않습니다.

### 보안

- 개발 도구가 끌어오던 하위 의존성을 `pnpm-workspace.yaml`의 `overrides`로 고쳐진 버전으로 올림. cross-spawn 7.0.6 → 7.1.2(ESLint, GHSA-ghv9-86vm-4v8m·GHSA-m6qr-m48x-3xhh), glob 13.0.7 → 14.0.6(Storybook 문서 생성 플러그인, GHSA-qxr8-q827-836c), minimatch 10.2.6 → 11.0.9(같은 경로, GHSA-g3hv-75wg-m249·GHSA-c859-jr93-m5j4). `pnpm audit` 알려진 취약점 0건

## [1.3.6] - 2026-11-27

API(`packages/core`)만 바뀝니다. 스키마는 바뀌지 않습니다.

### 수정

- 사서 문의(대화): 같은 밀리초에 잇달아 보낸 메시지는 보낸 시각이 같아, 사서 대화 목록의 "마지막 글"과 대화 순서가 질의 계획에 따라 흔들리던 것(`order by created_at`의 동점). 통계를 모아(`ANALYZE`) 계획이 색인 탐색으로 바뀌면 첫 글이 마지막 글로 보였음. 보낸 시각을 그 대화의 마지막 글보다 늘 1ms 이상 늦게 저장함. 시계를 멈추고 네 번 보낸 뒤 통계를 모아도 순서가 맞는지 테스트를 먼저 넣음(고치기 전 실패)

## [1.3.5] - 2026-11-27

시각 회귀 검사만 바뀝니다. 화면과 API는 바뀌지 않습니다.

### 수정

- 시각 회귀 `admin-loans`가 시각에 따라 실패하던 것. 데모 시드가 지금 시각으로 대출일·반납 예정일을 만들어, 날짜 글자 길이("11월 7일"·"11월 27일")와 D-n이 바뀌면 화면 밖 열까지 포함해 표 열 너비가 달라졌음(같은 코드로 CI에서 5,142px, 2% 차이). 대출 현황 표를 가리고 기준 이미지를 다시 만듦. Playwright 시계 고정은 데모 워커(PGlite)·토큰 시각과 어긋나 화면이 뜨지 않아 쓰지 않음
- `pnpm visual:docker`·`visual:update`가 저장소를 컨테이너에서 보지 못해도(Docker가 공유하지 않는 경로, 예: colima에서 `/tmp`) 아무것도 하지 않고 성공으로 끝나던 것. 컨테이너 안에서 저장소가 보이지 않으면 안내와 함께 멈춤(종료 코드 2)

## [1.3.4] - 2026-11-27

검색·분야 필터·사서 통계 API를 빠르게 합니다. 스키마(마이그레이션)는 바뀌지 않고, 결과(정렬·필터·초성 검색·패싯·대출 수)도 그대로입니다. 이용자 앱(`apps/mobile`)은 바뀌지 않습니다.

### 바뀜

- **누적 대출 수(`loanCount`)**: 책마다 부분 질의로 세던 것을 대출 표를 한 번 훑어 책별로 묶은 뒤 붙이게 바꿈(`SUMMARY_FROM`). `loans`에는 반납하지 않은 대출에만 걸린 부분 색인뿐이라, 책마다 대출 표 전체를 훑었음(둘러보기 한 번에 467번 × 489행, `EXPLAIN ANALYZE` 119ms → 4ms). 관련도·인기순 정렬과 사서 통계의 인기 도서가 이 값으로 정렬해 모든 후보 책에 대해 계산되던 것이 병목이었음
- **검색 건수·패싯**: 전체 건수와 분류·연도대·분야 패싯을 네 질의로 따로 세며 같은 검색어 조건(ILIKE)으로 장서를 네 번 훑던 것을 한 질의(CTE 한 번 훑기 + 차원별 참·거짓 열)로 합침
- **통계 수집**: 시드를 넣은 끝에 검색·통계가 읽는 표(`books`·`copies`·`loans`·`reservations`)를 `ANALYZE`. PGlite는 자동 통계 수집이 돌지 않아, 빈 통계로 대출 가능 필터(`exists`)가 책마다 복본 표를 훑는 계획을 골랐음(7.3ms → 1.7ms)
- 같은 장비·같은 부하에서 질의 시간(30회 중앙값, 수정 전 → 후): 검색(한강) 21.9 → 9.3ms, 분야 + 대출 가능 23.2 → 8.6ms, 둘러보기 77.0 → 5.1ms, 사서 통계 67.8 → 6.4ms, 책 상세 3.3 → 2.2ms

### 추가

- 결과 동일성 테스트(`search-equivalence.test.ts`): 둘러보기·인기순 2쪽·검색어·띄어쓰기 무시·초성·ISBN 붙임표·분야 + 대출 가능·분야 + 검색어·KDC 여러 개 + 연도·오래된 순·제목순 음반·없는 검색어·특수문자와 대시보드 통계를 고치기 전 코드로 만든 스냅숏과 비교, 목록의 대출 수를 책마다 센 값과 비교
- 성능 회귀 검사(`query-plan.test.ts`): 검색·책 상세·관련 도서·새로 들어온 책·통계가 보내는 질의를 모두 `EXPLAIN ANALYZE`해, 대출·복본·예약 표를 되풀이해 순차 탐색하며 2,000행 넘게 읽는 계획이 없는지 확인(고치기 전 코드에서는 대출 표 467번·22만 8천 행 등으로 실패)

## [1.3.3] - 2026-11-27

어드민 웹만 바뀝니다. 데스크톱(lg 이상) 모습은 그대로이고, 이용자 앱(`apps/mobile`)은 바뀌지 않습니다.

### 수정

- 어드민을 휴대폰 폭으로 보면 화면 머리글("LOG 00 · OVERVIEW", "ARCHIVE · HOLDINGS" 등)의 왼쪽이 잘려 보이던 것. 사이드바를 폭 0으로 접을 때 antd가 그리는 접힘 단추(`ant-layout-sider-zero-width-trigger`, 50×50, 배경과 같은 색)가 본문 첫 줄 위에 겹쳐 있었음. 이 단추는 `<span>`이라 키보드로 닿지 않고 아이콘 대비도 거의 없어서 끄고(`trigger={null}`), 좁은 화면에서만 머리글 왼쪽에 "메뉴" 단추(`aria-expanded`·`aria-controls`, 높이 44px)를 둠
- 좁은 화면에서 메뉴를 펼치면 본문이 약 180px로 눌려 통계 카드 글자가 세로로 쌓이고 가로로 59px 넘치던 것. 펼친 메뉴를 본문 위에 겹치는 서랍으로 바꾸고, 서랍 안 "메뉴 닫기" 단추로 초점을 옮기며 `Escape`·바깥 누르기·메뉴 고르기로 닫고 "메뉴" 단추로 초점을 돌려줌. 열린 동안 가려진 안내 띠·본문은 `inert`
- 접힌(폭 0) 메뉴 안의 링크 다섯 개가 보이지 않는데 Tab으로 닿던 것(`inert`). 좁은 화면에서는 폭 조절 손잡이도 숨김

### 추가

- 좁은 화면 E2E(`web-mobile`): 어드민 로그인 뒤 열 화면(대시보드·대출·반납 데스크·대출·예약·장서·장서 상세·도서 들이기·이용자·대화·소식)에서 머리글(HUD 머리글·제목)이 화면 안에 있고 다른 요소에 가리지 않는지(`elementFromPoint`), 가로 넘침이 없는지. 메뉴 서랍의 열기·닫기·초점·Tab 순서·axe
- 사서 콘솔 틀 단위 테스트(넓은 화면의 폭 조절 손잡이, 좁은 화면의 메뉴 단추·서랍·Escape·초점 복귀). 어드민 커버리지 기준을 줄 8→14%·문장 8→15%·함수 6→11%·분기 6→16%로 올림
- 시각 회귀 기준 이미지(어드민 모바일)를 새 머리글로 갱신

## [1.3.2] - 2026-11-27

품질 검사를 넓히고 CI를 빠르게 합니다. 이용자 앱(`apps/mobile`)은 바뀌지 않습니다.

### 추가

- **`pnpm check`**(`scripts/check.mjs`): CI와 같은 검사를 로컬에서 한 번에(단계 static·build·e2e·lighthouse·flutter). CI 작업도 같은 단계를 부름
- **커버리지**: `@vitest/coverage-v8`과 `flutter test --coverage`. 로직 계층(domain·core·web-kit·api) 줄·문장 80% 이상, 모든 패키지는 지금 값 아래로 내려가지 않게 기준선(`packages/config/coverage.mjs`, 각 vitest 설정, `coverage-baseline.json`). 커버리지 표를 CI 작업 요약에 씀(`scripts/coverage-report.mjs`, `pnpm coverage`)
- 로직 계층 테스트: web-kit API 경로 표·네트워크/형식 오류·데모/대체 부팅·실시간 재연결·안내 띠·모니터링, core 계정·사서 문의 대화, api 메일·업로드 저장소 대체
- **시각 회귀**: Playwright `toHaveScreenshot`으로 검색 웹·어드민 주요 화면(데스크톱·모바일)과 Storybook 모든 스토리를 비교(`e2e/tests/visual.spec.ts`). 기준 이미지는 CI와 같은 Linux(Playwright 공식 이미지)에서 만듦(`pnpm visual:docker`·`visual:update`)
- **API 부하 측정**(로컬 전용): `pnpm bench:api`(autocannon, PGlite 메모리·빈 포트)
- 접근성: 좁은 화면(검색 웹 첫 화면·검색·상세, 어드민 로그인)과 도서 들이기 대화상자에도 axe
- `docs/quality.md`: 검사 단계·커버리지·시각 회귀·CI 구성

### 바뀜

- CI: 작업마다 `pnpm check <단계>`를 부름. 바뀐 경로로 웹·앱 작업을 고름, PR 정적 검사는 `turbo --affected`, `.turbo`·Vite·Storybook·Flutter pub 캐시, build·e2e는 Playwright 공식 컨테이너(브라우저 내려받기 없음), build의 데모 빌드를 E2E·Lighthouse가 다시 씀(`E2E_PREBUILT=1`), E2E를 세 조각으로 나누고 CI 작업자를 2→3으로, 실패할 때만 리포트·차이 이미지·Lighthouse 결과를 올림(7일)
- ESLint: 이름 있는 스크롤 영역(`role="region"`)은 `tabIndex={0}`을 허용

### 수정

- 검색 웹 첫 화면이 휴대폰 폭에서 19px 옆으로 넘치던 것(기운 장면 패널을 가로로 자름). 좁은 화면 E2E가 화면이 다 뜨기 전에 재던 것을 고치면서 드러남
- 검색 웹 책 상세의 소장 정보 표: 좁은 화면에서 가로로 스크롤되는데 키보드로 닿지 않던 것(axe `scrollable-region-focusable`, `role="region"`·이름·`tabIndex`)

## [1.3.1] - 2026-11-27

외부 API·DB·표지 서버가 끊겨도 세 화면 축이 내용과 함께 뜨는지 넓게 확인하고, 오프라인에서 모두 같은 모양이던 기본 썸네일을 책마다 다른 생성 표지로 바꿉니다. 이용자 앱 버전도 1.3.1로 맞춥니다.

### 바뀜

- **생성 표지**: 표지 그림이 없거나 받지 못할 때(오프라인·차단) 보이던 기본 썸네일을 분류(KDC) 색 + 분야(장르)별 색 이동, ISBN 해시로 고른 무늬(6가지 × 자리 4 × 기울기 8)와 무늬 색, 제목·저자로 그리는 생성 표지로 바꿈. 같은 분야 안에서도 모양이 겹치는 경우가 1% 미만. 계산은 `coverDesign`(`@r0/domain`)이고 앱(`cover_design.dart`)이 같은 값을 냄(양쪽 테스트가 같은 기준 값 확인). 글자 아래를 어둡게 눌러 대비를 지킴. 표지 이름은 "「제목」 생성 표지"
- 표지 처리 결정: Open Library 표지는 서지 데이터와 달리 CC0가 아니고(대량 내려받기 금지), Cover Art Archive 그림은 각 권리자 저작권이라 저장소에 넣지 않음. YES24 표지는 지금처럼 링크만 함(`docs/offline.md`)
- 앱 문서 제목을 `R0 도서관 앱`으로 맞춤(앱이 뜬 뒤 `R0 도서관`으로 바뀌던 것)

### 추가

- 오프라인 E2E를 모든 화면으로 넓힘: 검색 웹 첫 화면·검색·분류·분야·대출 가능 필터·음반·초성·상세·로그인·내 서재 연장·예약·없는 주소, 어드민 대시보드·대출·반납 데스크·대출·예약·장서·이용자·소식 목록·장서 상세·도서 들이기·사서 문의 대화, 배포와 같은 CSP로 띄운 빌드. 화면마다 axe 검사, 표지 말고 바깥 요청 0건, 깨진 그림 0, 같은 분야 책끼리 무늬가 다른지 확인
- 앱 오프라인 E2E(`mobile`)에 검색 → 상세(생성 표지) → 대화를 더함
- Storybook 표지 스토리: 음반, 같은 분야 여섯 권

### 수정

- Playwright 프로젝트의 파일 고르기 정규식을 파일 이름 끝(`offline.spec.ts$` 등)에 맞춤. 저장소 경로에 `offline`·`mobile`이 들어가면 도우미 파일까지 테스트로 잡혀 실행되지 않던 문제
- 앱 E2E의 데모 안내 찾기가 같은 문구 두 곳에 걸려 실패하던 것

## [1.3.0] - 2026-11-27

어드민 웹만 바뀝니다. 이용자 앱(`apps/mobile`)은 바뀌지 않습니다.

### 추가

- 어드민 왼쪽 사서 메뉴(사이드바) 폭 조절: 메뉴 오른쪽 경계의 손잡이를 끌어 넓히거나 좁힘(최소 184px·기본 232px·최대 360px). 더블클릭하면 기본 폭으로 돌아가고, 정한 폭은 이 브라우저에 남음(`localStorage` `r0.admin.sidebarWidth`, 읽을 때 zod/mini로 검증하고 범위 밖은 잘라 냄, 기본 폭이면 지움). 좁은 화면에서 메뉴가 접히면 손잡이도 숨김
- 공통 `ResizeHandle`(`@r0/ui`): ARIA 창 나누기 패턴(`role="separator"`, `aria-orientation="vertical"`, `aria-valuenow/min/max`, `aria-controls`, 이름). 키보드 ←/→(16px, Shift는 64px)·Home/End(최소·최대)·Enter(기본 폭), 포인터(마우스·터치·펜, 포인터 캡처, `touch-action: none`), `:focus-visible` 외곽선, 맞힘 영역 24px. Storybook 스토리(키보드·끌기 상호작용 포함)와 단위 테스트, 어드민 E2E(키보드·끌기·새로 고침 뒤 유지·더블클릭)

## [1.2.0] - 2026-11-27

장서와 음반을 크게 늘리고 분야(장르) 필터를 더합니다. 이용자 앱 버전(`pubspec.yaml`·정보 화면)도 1.2.0으로 맞춥니다.

### 추가

- **장서 확대**: 도서 219권·음반 62장을 더해 장서가 186종에서 467종(도서 393·음반 74)이 됨. 추리소설 32·SF소설 31·판타지소설 25·라이트노벨 16·한국소설 17·유럽소설 13·영미소설 12·일본소설 11권과 무협·호러·한국 고전·중국 고전·청소년·에세이·시·만화·인문·과학·경제·컴퓨터·역사를 고전부터 최근작까지 국내외로 섞음. 음반은 가요 23·록 10·팝 8·인디·록 7·재즈 6장과 클래식·OST·힙합·J-POP, **마크툽(MAKTUB)의 「Red Moon: To You My Light」**(2019, MAKTUB Company, 바코드 0190295400712)와 Red Moon 연작(Supernova·Beyond The Light)을 신착으로 넣음
- `pnpm snapshot:expansion`(`packages/domain/scripts/build-expansion.mts`, 목록은 `expansion-picks.ts`): 도서는 Open Library(CC0)의 한국어 판본을 먼저 찾고 없으면 YES24 Open API 검색 결과를, 음반은 MusicBrainz(CC0) 발매본(실물 CD·LP 우선, 없으면 디지털 발매본, EAN-13 검사 숫자 확인)을 씀. 서지 정보만 담고(소개 글 없음) 표지는 YES24 상품 표지 주소만 링크(도서 219권 모두, 음반 일부). 표지가 없거나 닿지 않으면 기본 썸네일. 분야와 맞지 않는 판(어학 교재·만화판·원문판 등)은 `excludedIsbns`로 뺌. `R0_APPEND=1`이면 찾지 못한 것만 이어서 찾음
- **분야(장르) 필터**: 검색 조건 `category`와 분야별 권수 패싯(`facets.categories`, 많은 순, 분야 조건을 빼고 셈). 검색 웹 필터의 "분야(장르)" 선택(주소에 남음), 이용자 앱 검색의 "분야(장르)" 선택(서버·데모 모두). 검색 웹 첫 화면에 "장르 서가" 장면(추리·판타지·SF·라이트노벨·만화·가요로 바로 가기). 책 상세의 "같은 저자·분류의 책"(앱도 같음)은 같은 저자와 같은 분야로 추천하며, 늘어난 분야 덕에 추천이 넓어짐
- 마이그레이션 5: `books.source`에 `musicbrainz` 허용, 분야 색인 `books_category_idx`. 서지 출처 이름은 `sourceLabel`(`@r0/domain`)로 모아 검색 웹·어드민 책 상세가 함께 씀
- 시드: 확대 자료마다 복본(1~2권), 지난 대출 160건, 지금 대출 몇 건을 더함(별도 난수라 기존 장서의 복본·대출은 그대로)

### 바뀜

- 검색 웹 첫 화면 서가별 권수를 위쪽 100권이 아니라 전체 장서의 분류 패싯으로 셈(지금 빌릴 수 있는 권수도 따로 조회)
- 출처 표기: 검색 웹 바닥글·앱 정보 화면·어드민 들이기 안내에 MusicBrainz(CC0)를 더함
- 앱 데모 시드(`assets/demo/seed.json`)를 다시 만듦(467종)

### 수정

- 검색 웹 결과 쪽 이동: 장서가 늘어 쪽 번호가 수십 개 늘어서던 것을 처음·끝 쪽과 지금 쪽 앞뒤 두 쪽만 보이고 사이는 줄임표(…)로 줄임. 쪽 링크 이름을 보이는 숫자와 맞춤(`aria-label="1쪽"` → 숫자 + 화면 밖 "쪽", axe `label-content-name-mismatch`)
- 검색 주소의 자료 유형(`kind=music`)을 서버 경로 표(`searchInputFromQuery`)가 읽지 않아 검색 웹의 "자료 유형" 필터가 결과에 반영되지 않던 문제(먼저 실패하는 테스트를 넣음)

## [1.1.2] - 2026-11-27

서버 코드만 바뀝니다. 웹 화면과 이용자 앱(`apps/mobile`, 1.1.0)은 그대로입니다.

### 바뀜

- API 서버의 YES24 Open API 호출(`apps/api/src/yes24.ts`의 상품 검색·작가 정보)을 Fetch API 직접 호출에서 [ky](https://github.com/sindresorhus/ky)로 바꿈. 키 머리글(`X-Api-Key`)과 제한 시간(`YES24_TIMEOUT_MS`, 기본 4초)은 `ky.create`에 모으고, 재시도와 HTTP 오류 예외는 꺼서 이전과 같게 동작함(결과 없음 404는 빈 목록, 그 밖의 오류·시간 초과는 스냅숏으로 대신함, 키가 없으면 YES24를 부르지 않음). 테스트용 `fetcher` 주입은 ky의 `fetch` 옵션으로 유지

## [1.1.1] - 2026-11-27

웹 코드만 바뀝니다. 이용자 앱(`apps/mobile`)은 바뀌지 않아 1.1.0 그대로입니다.

### 바뀜

- 웹 API 클라이언트(`@r0/web-kit`의 `createApi`)와 서버 연결 확인(`probeServer`)의 HTTP 호출을 Fetch API 직접 호출에서 [ky](https://github.com/sindresorhus/ky)로 바꿈. 로그인 토큰은 `beforeRequest` 훅으로 붙이고, 로그인을 실어 보낸 요청이 401이면 `afterResponse` 훅에서 저장한 로그인을 지움. 재시도·기본 제한 시간·HTTP 오류 예외는 꺼서 이전과 같게 동작함(서버 확인 제한 시간 2.5초, 네트워크 오류·오류 응답·응답 형식 검증 그대로). 테스트용 `fetcher` 주입은 ky의 `fetch` 옵션으로 유지. 데모·대체 모드(MSW)와 CSP `connect-src`는 그대로
- 검색 웹 첫 화면 JS가 약 9 kB(brotli) 늘어남(119.8 → 128.6 kB, 예산 160 kB)

## [1.1.0] - 2026-11-23

이용자 앱 버전(`pubspec.yaml`·정보 화면)도 1.1.0으로 맞춥니다. 직전 `[Unreleased]`에 모아 둔 변경(YES24 검색·책소개·표지·음반 자료·장서 다양성)과 이번 RSS·대화 스트리밍을 한 릴리스로 묶었습니다.

### 추가

- 검색 웹 RSS 피드 `/feed.xml`(RSS 2.0, `<language>ko`): 도서관 공지·행사와 신착 도서를 최신순으로 냄. 빌드할 때 정적 파일로 만들어 서버가 필요 없고(`apps/search/feed-plugin.ts`), 항목마다 제목·주소(절대 주소)·guid·날짜·설명을 넣음. 이용자 정보는 나오지 않음. 페이지 `<head>`에 자동 발견 링크, 소식 장면에 "RSS 구독" 링크, `vercel.json`에서 `application/rss+xml`로 응답하고 SPA 경로 예외를 테스트로 지킴. 소식 원본(`demoNotices`)과 피드 만들기(`buildRss`·`libraryFeedItems`)는 `@r0/domain`(`feed.ts`)에서 시드와 함께 씀
- 어드민 대화 스트리밍: 데모 이용자의 자동 답이 `async function*` 제너레이터(`streamText`, `@r0/web-kit`)로 글자(이모지·조합 문자는 한 글자)마다 조금씩 나타남(최대 45조각, 약 1.3초). "동작 줄이기"를 켜면 처음부터 전체가 보이고, 스크린리더에는 전체 글이 메시지가 도착할 때 한 번만 읽힘(보이는 글은 `aria-hidden`, 전체 글은 화면 밖 글)
- YES24 Open API(`YES24_API_KEY`)로 어드민 도서 들이기 검색. 저자 역할 표시 정리, 분류를 KDC 주류로 옮김, ISBN 없는 묶음 상품은 건너뜀, 결과 없음(404)은 빈 목록으로, 장애·시간 초과는 스냅숏으로 대신함. 표지는 저장하지 않고 "표지: YES24" 표기와 상품 링크를 함께 보임
- 마이그레이션 2: `books.source`에 `yes24` 허용(이미 들인 `aladin` 행은 그대로)
- 책소개·목차·작가 소개: YES24에서 장서를 들일 때 책소개·목차를 저장하고 작가 소개를 한 번 더 받아 붙임. 책 상세에 구역으로 보임(목록 응답에는 싣지 않음). 마이그레이션 3: `books.description`·`toc`·`author_bio`
- 데모 장서 표지: `pnpm snapshot:covers`가 스냅숏 ISBN을 YES24로 조회해 `covers.json`에 표지 주소만 적음(110권 중 104권, 10권은 같은 제목·저자의 다른 판). 표지 출처를 YES24 상품 링크로 연결하고, 그림을 받지 못하면 기본 썸네일로 대신함. 앱 데모 시드에도 반영
- **음반(music) 자료 유형**: 마이그레이션 4 `books.kind`('book'|'music'), EAN-13 식별자. YES24 `MUSIC` 카테고리로 검색하고 KDC 600번대로 분류. 도서 들이기·장서 목록·책 상세·검색 웹·앱 전체에 음반 자료 유형을 반영
- **장서 다양성 확대**: YES24 큐레이션 91종(`yes24-books.json`) 추가 — 판타지·SF·라이트노벨·기술(500)·예술·음악(600)·어학(700)·문학 등 KDC 10개 주류 전반. 데모 시드 186권으로 늘림
- **기본 썸네일**: 표지를 받지 못한 도서·음반에 KDC·장르를 표시한 기본 썸네일 표시(`BookCover` 컴포넌트 — 로딩 실패도 자동 대체)

### 바뀜

- 책 상세·목록 화면을 교보문고 느낌으로: 그림자가 있는 큰 표지 무대, 저자·출판사·출간 연도를 구분선으로 잇는 줄, 분류 경로, 오른쪽 소장 현황 상자와 구역 바로가기
- 알라딘 Open API 서비스 종료(2026-10-30)로 알라딘 어댑터(`apps/api/src/aladin.ts`)와 `ALADIN_*` 환경 변수를 제거함

### 수정

- 이용자 앱 웹 빌드에 OG 이미지(`og.png`)가 빠져 공유 미리보기가 비던 문제 — OG 생성 스크립트에 앱을 더하고 이미지를 넣음

## [1.0.0] - 2026-11-22

첫 릴리스입니다. 도서관 장서 관리 서비스 R0의 세 화면 축(이용자 앱·도서관 내부 검색 웹·도서관 어드민 웹)과 API 서버를 공개 데모로 볼 수 있게 했습니다.

### 추가

- 모노레포 기반(pnpm·Turborepo·TypeScript strict·ESLint·Prettier·Vitest)과 CI
- `packages/domain`: API·토큰·실시간 메시지 스키마(zod/mini), KDC 분류·청구기호, 이용 규칙, Open Library(CC0) 실제 서지 정보 스냅숏 96권 + 들일 후보 14권
- `packages/core`: PostgreSQL·PGlite 공통 SQL 업무 로직(검색·초성 검색·필터·대출·반납·연장·예약·보관 만료·연체 정지·대화·통계·로그인·PKCE)과 경로 표
- `apps/search`: 도서관 내부 검색 웹(React 19·Vite 8·vanilla-extract·TanStack Query·React Router). stanza27 연출의 오프닝과 분류별 서가 장면, 검색(초성·띄어쓰기 무시)·분류·연도·연대·대출 가능·정렬 필터와 쪽 이동(조건은 주소에 남음), 책 상세(복본·청구기호·위치·반납 예정), 예약, 내 서재(연장·예약 취소·지난 대출), '이용자로 둘러보기'
- `apps/admin`: 도서관 어드민 웹(antd 6 다크 테마). 대시보드(합계·14일 대출·분류별 대출·연체·인기), 대출·반납 데스크(예약 보관 안내·연체 정지), 대출 현황·예약·장서·책 관리(복본 추가·상태·표지 올리기)·도서 들이기(알라딘/스냅숏)·이용자(정지 해제)·실시간 대화(WebSocket, 사진)·소식, '사서로 둘러보기'
- `apps/mobile`: 이용자 앱(Flutter). 하단 메뉴(피드·검색·내 서재·대화·정보), 검색(초성·분류·연도·대출 가능·정렬), 책 상세·예약·검색 웹 웹뷰, 내 서재(연장·예약 취소), 사서와의 대화(사진·실시간), 도서관 계정 로그인(flutter_web_auth_2 + PKCE, flutter_secure_storage), 푸시(Firebase 설정이 있을 때만). 서버가 없거나 닿지 않으면 앱에 든 시드로 동작하고 안내 띠를 보임. 글꼴·로고·앱 아이콘·스플래시를 앱에 넣고, 웹 빌드는 바깥 요청 없이 뜸. GitHub Pages 배포 워크플로
- `packages/demo`·`packages/web-kit`: 서버가 없거나 닿지 않으면 브라우저 안 PGlite(Web Worker)+MSW 데모 백엔드로 대신하고 안내 띠와 데이터 초기화를 보임, 응답 검증 API 클라이언트, 실시간 재연결, Sentry(DSN이 있을 때만)·web-vitals
- `packages/ui`: 색·글꼴 토큰, CRT 번짐 필터, HUD 버튼, 로그 패널, 별 배경, 글자 표지, 입력칸, Storybook 10(axe)
- 로고·파비콘·OG: 흰 리본 R 로고(Magnific/Freepik 무료 벡터, 저작자 표기)로 파비콘(ICO·PNG)·앱 아이콘·OG 이미지(1200×630)와 og/twitter 메타
- 검사: Vitest·Testing Library, 스토리 axe, Playwright E2E(axe·키보드·좁은 화면·CSP 헤더·네트워크 차단 오프라인, 앱 웹 빌드), flutter test(데모 규칙·위젯·접근성 기준), size-limit, Lighthouse CI, CI 작업 분리
- `apps/api`: Fastify 5 서버. PostgreSQL에 3초 안에 닿지 않으면 PGlite로 대신함, 알라딘 TTBKey가 있을 때만 알라딘 검색(실패하면 스냅숏), 표지·사진 업로드(sharp WebP, S3 호환 저장소나 로컬), WebSocket 대화, 앱 로그인 화면, 예약 도착 메일
- 요건 밖에서 더한 것: 초성·띄어쓰기 무시 검색과 관련도 정렬, 분류·연대 집계(필터 옆 권수), 예약 보관 기한(3일) 자동 만료와 다음 예약자 넘김, 연체 반납 시 대출 정지와 사서의 정지 해제, 청구기호(KDC 기반) 자동 부여, 어드민 데모의 이용자 자동 응답, 데이터 초기화 버튼, 운영과 같은 보안 헤더(CSP) E2E, 앱 웹 빌드의 접근성 트리 항상 켜기, 경로별 지연 로딩(어드민 첫 JS 44 kB)

### 배포

- 이용자 앱(Flutter 웹): GitHub Pages https://ryushin01.github.io/R0/
- 검색 웹·어드민 웹: Vercel `r0-search`·`r0-admin`(GitHub 연결, main만 배포) https://r0-search-ryushin01.vercel.app/ · https://r0-admin-ryushin01.vercel.app/
