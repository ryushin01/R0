# R0 (Read Zero)

[![CI](https://github.com/ryushin01/R0/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ryushin01/R0/actions/workflows/ci.yml)
![version](https://img.shields.io/badge/version-1.6.0-c6f5ff?labelColor=05080b)

도서관 장서 관리 서비스입니다. 이용자는 **앱**으로 소식을 보고 책을 찾고 빌린 책·예약을 챙기며 사서에게 묻고, 도서관 안에서는 **검색 웹**으로 장서를 찾고, 사서는 **어드민 웹**에서 대출·반납·예약·장서·이용자·대화를 관리합니다. 실제 서지 정보(도서 Open Library·음반 MusicBrainz, 모두 CC0 스냅숏과 YES24 큐레이션)로 **장서 467종(도서 393권·음반 74장)**을 갖췄습니다. 추리·판타지·SF·라이트노벨부터 한국·일본·영미·유럽 문학, 무협·호러·만화·인문·과학·컴퓨터, 가요·록·팝·재즈·클래식 음반까지 분야(장르)로 찾을 수 있습니다. YES24 Open API 키가 있으면 장서 들이기에서 YES24를 검색합니다(알라딘 Open API는 2026-10-30 종료). 이용자 정보는 모두 가상입니다.

**[검색 웹 데모](https://r0-search-ryushin01.pages.dev/)** · **[어드민 데모](https://r0-admin-ryushin01.pages.dev/)** · **[앱 데모](https://ryushin01.github.io/R0/)** · 로그인 화면에서 **이용자로 둘러보기** 또는 **사서로 둘러보기**를 누르면 됩니다.

> **프로젝트 상태:** 포트폴리오 프로젝트입니다. 실제 도서관에서 쓰지 않으며, 이용자 이름·이메일·대출 기록은 모두 가상 데이터입니다. 공개 데모는 서버 없이 브라우저·앱 안 데이터로 동작합니다.

## 목차

- [핵심 화면](#핵심-화면)
- [주요 기능](#주요-기능)
- [기술 스택](#기술-스택)
- [시작하기](#시작하기)
- [프로젝트 구조](#프로젝트-구조)
- [문서](#문서)
- [웹 폰트](#웹-폰트)
- [출처](#출처)

## 핵심 화면

![검색 웹 첫 화면](docs/screenshots/search-home.png)

| 검색 결과                                         | 책 상세                                      | 서가 장면                                             |
| ------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------- |
| ![검색 결과](docs/screenshots/search-results.png) | ![책 상세](docs/screenshots/search-book.png) | ![서가 장면](docs/screenshots/search-shelf-scene.png) |

| 어드민 로그인                                      | 대시보드                                          | 대출·반납 데스크                                            | 실시간 대화                                         |
| -------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------- |
| ![어드민 로그인](docs/screenshots/admin-login.png) | ![대시보드](docs/screenshots/admin-dashboard.png) | ![대출·반납 데스크](docs/screenshots/admin-circulation.png) | ![실시간 대화](docs/screenshots/admin-messages.png) |

| 앱 첫 화면                                    | 피드                                   | 검색                                     | 내 서재                                    |
| --------------------------------------------- | -------------------------------------- | ---------------------------------------- | ------------------------------------------ |
| ![앱 첫 화면](docs/screenshots/app-login.png) | ![피드](docs/screenshots/app-feed.png) | ![검색](docs/screenshots/app-search.png) | ![내 서재](docs/screenshots/app-shelf.png) |

### 공개 데모

| 화면 축                 | 주소                                             | 들어가는 방법                       |
| ----------------------- | ------------------------------------------------ | ----------------------------------- |
| 도서관 내부 검색 웹     | https://r0-search-ryushin01.pages.dev/           | 로그인 화면의 **이용자로 둘러보기** |
| 도서관 어드민 웹        | https://r0-admin-ryushin01.pages.dev/            | 로그인 화면의 **사서로 둘러보기**   |
| 이용자 앱(Flutter 웹)   | https://ryushin01.github.io/R0/                  | 첫 화면의 **이용자로 둘러보기**     |
| Storybook(공통 UI, axe) | https://r0-search-ryushin01.pages.dev/storybook/ | —                                   |

- 데모 계정: 이용자 `이하늘`(이용증 `20260001`, 비밀번호 `1234`), 사서 `librarian@r0.example`(비밀번호 `read-zero-demo`). 공개 데모 전용 가상 계정입니다.
- 데모 데이터는 브라우저 안(PGlite, IndexedDB)이나 앱 안에만 있어 서로 섞이지 않고, 화면 위 **데이터 초기화**(웹)나 앱 다시 열기로 처음 상태가 됩니다. 검색 웹과 어드민 웹은 주소가 달라 데이터도 따로입니다.

## 주요 기능

- 검색 웹: **RSS 피드**(`/feed.xml`, 도서관 소식과 신착 도서를 RSS 2.0으로 구독), 검색(제목·저자·출판사·ISBN, 초성 `ㅊㅅㅈㅇㅈ`, 띄어쓰기 무시), 자료 유형·**분야(장르)**·분류(KDC)·출판 연도·연대·대출 가능·정렬 필터, 첫 화면 분류별 서가와 장르 서가, 책 상세(복본 등록번호·청구기호·위치·반납 예정, **청구기호 쪽지 인쇄**), 예약, 내 서재(연장·예약 취소·지난 대출)
- 어드민 웹: 왼쪽 메뉴 폭 조절(경계 손잡이를 끌거나 ←/→·Home/End, 더블클릭은 기본 폭, 폭은 브라우저에 저장), 대시보드(합계·14일 대출·분류별 대출·연체·인기), 대출·반납 데스크(연체 정지, 예약자 보관 안내), 대출 현황·예약·장서(복본 추가·상태·표지 올리기)·도서 들이기·이용자(정지 해제)·실시간 대화(사진, 데모는 이용자가 자동으로 답하고 답이 조금씩 나타남)·소식(앱 피드로)
- 앱: 피드·검색(분야(장르)·분류·연도 필터)·내 서재·대화(사진)·정보(하단 메뉴), 검색 웹을 앱 안 웹뷰로 열기(모바일)
- 앱 당겨서 새로 고침: 피드·검색·내 서재·대화·책 상세에서 맨 위에서 아래로 당기거나 **새로 고침** 버튼을 누르면 다시 불러옵니다(시작·끝을 스크린리더에 알림, 데모·오프라인에서도 동작)
- 예약 도착 알림: 메일(`SMTP_URL`)과 앱 푸시(Firebase Cloud Messaging, 서버의 `FCM_*`와 앱의 `R0_FIREBASE_*`가 있을 때)를 함께 보냅니다. 설정이 없으면 로그에만 남습니다
- 앱 오류 수집: `R0_FIREBASE_*`를 넣은 안드로이드·iOS 배포 빌드에서 Firebase Crashlytics로 보냅니다(웹·데모·디버그에서는 끔)
- 네트워크가 끊겨도: 세 화면 축 모두 바깥 요청 없이 뜨고, 서버에 닿지 않으면 브라우저·앱 안 데이터로 대신하며 안내합니다(`docs/offline.md`)

### 안 되는 것(데모)

- 실제 메일·푸시 발송과 앱 오류 수집(설정이 없어 꺼져 있음. 푸시·오류 수집은 실제 Firebase 키로 확인하기 전), YES24 검색(키가 없어 스냅숏 사용), 서버 저장(데모 데이터는 이 브라우저·앱에만 남음)
- 앱의 도서관 계정 로그인(OAuth+PKCE)은 API 서버를 띄웠을 때만 됩니다. 데모는 **이용자로 둘러보기**로 들어갑니다

## 기술 스택

| 영역 | 사용                                                                                                                                                                                                             |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 앱   | Flutter 3.47(피드·대화·하단 메뉴), GetX, dio, web_socket_channel, flutter_secure_storage, image_picker, url_launcher, webview_flutter, flutter_web_auth_2, firebase_core·firebase_messaging·firebase_crashlytics |
| 웹   | React 19, Vite 8, antd 6(어드민), vanilla-extract, TanStack Query, React Router, zod/mini, Sentry(DSN이 있을 때만), web-vitals                                                                                   |
| 서버 | Node.js 24, Fastify 5, ws, PostgreSQL(`pg`), PGlite(로컬·테스트·대체), jose, sharp, nodemailer, FCM HTTP v1(ky), S3 호환 저장소(@aws-sdk/client-s3)                                                              |
| 데모 | MSW(HTTP·WebSocket) + PGlite(Web Worker, IndexedDB) — 서버와 같은 업무 코드(`packages/core`)를 브라우저에서 돌림                                                                                                 |
| 품질 | TypeScript strict, ESLint(FSD 계층 규칙)·Steiger, Prettier, Vitest·Testing Library, Storybook 11(axe), Playwright(E2E·axe), size-limit, Lighthouse CI, flutter test                                              |

디자인은 [stanza27.com](https://stanza27.com/)의 구도·연출·색감·타이포를 사용 허락을 받아 따랐습니다(`docs/design.md`).

## 시작하기

Node.js 24 이상과 pnpm(`corepack enable pnpm`)이 필요합니다. `.env` 없이 데모 데이터로 동작합니다.

```bash
pnpm install
pnpm dev            # API http://127.0.0.1:4000 · 검색 http://localhost:5173 · 어드민 http://localhost:5174
pnpm dev:search     # 검색 웹만(서버 없이 브라우저 안 데모 백엔드)
```

- 웹을 API 서버와 붙이려면 `apps/search/.env.local`·`apps/admin/.env.local`에 `VITE_API_URL=http://127.0.0.1:4000`. 서버 환경 변수는 `apps/api/.env.example`(PostgreSQL·YES24 API 키·S3·SMTP·FCM 서비스 계정 `FCM_PROJECT_ID`·`FCM_CLIENT_EMAIL`·`FCM_PRIVATE_KEY`·JWT 비밀값 — 모두 선택)
- 앱(Flutter 3.47):

```bash
cd apps/mobile
flutter pub get
flutter run -d chrome --dart-define=R0_DEMO=true                       # 앱 안 데모 데이터
flutter run --dart-define=R0_API_URL=http://10.0.2.2:4000              # 안드로이드 에뮬레이터 + 로컬 API
```

- 푸시와 오류 수집은 `--dart-define=R0_FIREBASE_API_KEY=… R0_FIREBASE_APP_ID=… R0_FIREBASE_SENDER_ID=… R0_FIREBASE_PROJECT_ID=…`(웹은 `R0_FIREBASE_VAPID_KEY`)를 모두 줄 때만 켜집니다. Firebase 콘솔 준비 순서는 [외부 연동](docs/INTEGRATION.md#firebase)에 있습니다.

### 검사

```bash
pnpm check                   # CI와 같은 검사 전부(단계별: pnpm check static|build|e2e|lighthouse|flutter)
pnpm coverage                # 커버리지 표(로직 계층 80%·기준선)
pnpm visual:docker           # 시각 회귀(Linux Docker, 기준 다시 만들기는 visual:update)
pnpm bench:api               # API 부하(로컬 PGlite만)
pnpm screenshots             # README 스크린샷 다시 찍기(docs/screenshots, 앱은 Flutter 웹 빌드가 있을 때)
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test
pnpm test:stories            # 스토리 axe
VITE_DEMO_MODE=1 pnpm build && pnpm size && pnpm lhci
pnpm e2e                     # Playwright(먼저 pnpm --filter @r0/e2e exec playwright install chromium)
cd apps/mobile && flutter analyze && flutter test
```

자세한 기준과 CI 구성은 `docs/quality.md`.

### 오프라인 동작

외부 API·서버·DB가 끊겨도 화면이 비지 않습니다. API 서버는 2.5초, PostgreSQL은 3초, YES24는 4초 안에 답하지 않으면 각각 브라우저·앱 안 데이터, PGlite, 저장해 둔 스냅숏으로 대신하고 `role="status"` 안내(앱은 같은 뜻의 안내 띠)를 띄웁니다. 글꼴·로고·데이터는 모두 저장소에 들어 있습니다. 자세한 표는 `docs/offline.md`.

## 프로젝트 구조

```
apps/
├─ api/        API 서버 (Fastify)
├─ search/     도서관 내부 검색 웹
├─ admin/      도서관 어드민 웹
└─ mobile/     이용자 앱 (Flutter)
packages/
├─ domain/     계약·규칙·서지 스냅숏
├─ core/       SQL 업무 로직 (서버와 브라우저 데모가 함께 씀)
├─ demo/       브라우저 데모 백엔드 (PGlite + MSW)
├─ web-kit/    웹 공통 (API 클라이언트·세션·실시간)
├─ ui/         디자인 토큰·컴포넌트·브랜드
└─ config/     공통 설정 (ESLint FSD 규칙 등)
e2e/           Playwright E2E
docs/          문서와 스크린샷
```

## 문서

| 문서                                                 | 내용                                                                     |
| ---------------------------------------------------- | ------------------------------------------------------------------------ |
| [아키텍처](docs/ARCHITECTURE.md)                     | 구성 요소, 요청 흐름(서버·브라우저 데모), 웹 코드 구조, 결정 기록        |
| [시퀀스 다이어그램](docs/sequence-diagrams.md)       | 웹 시작과 데모 대체, 앱 로그인(PKCE), 반납과 예약 보관·알림, 실시간 대화 |
| [API](docs/API.md)                                   | 인증, 오류, 공개·이용자·사서 경로, 업로드, 실시간                        |
| [개발 가이드](docs/DEVELOPMENT.md)                   | 브랜치·커밋·PR, 커밋 전 검사, 문제 해결                                  |
| [품질 검사](docs/quality.md)                         | `pnpm check` 단계, 커버리지, 시각 회귀, 성능, 접근성, CI                 |
| [디자인](docs/design.md)                             | 레퍼런스와 구현, 디자인 토큰, 화면 축별 적용, 접근성 보정                |
| [오프라인 동작](docs/offline.md)                     | 외부 의존이 끊겼을 때의 대체 방식, 생성 표지, 데모 백엔드                |
| [외부 연동](docs/INTEGRATION.md)                     | YES24·PostgreSQL·S3·SMTP·FCM·Crashlytics·Sentry 설정과 없을 때           |
| [배포](DEPLOYMENT.md) · [운영 런북](docs/RUNBOOK.md) | 환경·환경 변수·릴리스·롤백, 확인할 곳과 자주 겪는 상황                   |
| [보안 정책](SECURITY.md) · [로드맵](ROADMAP.md)      | 제보 방법·비밀값·입력 검증, 버전별 흐름과 다음 후보                      |
| [변경 기록](CHANGELOG.md) · [작업 규칙](AGENTS.md)   | 버전별 변경 내용, 에이전트·기여 규칙                                     |

## 웹 폰트

Signika(SIL OFL 1.1), 카카오 작은글씨(Kakao Corp, SIL OFL 1.1, 눈누), Overpass(SIL OFL 1.1), Stylish(SIL OFL 1.1), Varela Round(SIL OFL 1.1), Pretendard(길형진, SIL OFL 1.1). 웹은 npm 패키지(@fontsource, pretendard)와 `packages/ui/src/fonts/files`(카카오 작은글씨), 앱은 `apps/mobile/assets/fonts`(OFL 파일 포함). OG 이미지 생성에만 Exo 2·Cabin(OFL)을 씁니다.

## 출처

- **로고**: "Branding identity corporate vector logo R design" — Designed by Freepik, [Magnific(옛 Freepik) 무료 벡터](https://www.magnific.com/free-vector/branding-identity-corporate-vector-logo-r-design_23214892.htm). 무료 라이선스 조건에 따라 출처를 표기합니다(검색 웹 바닥글, 어드민 메뉴·로그인 화면, 앱 첫 화면·정보 화면). 원본 `packages/ui/brand/logo-original.jpg`
- **서지 정보**: 도서 [Open Library](https://openlibrary.org/) 데이터(CC0), 음반 [MusicBrainz](https://musicbrainz.org/) 데이터(CC0, 발매본 주소를 자료마다 남김), Open Library에 없는 도서와 분류 큐레이션은 [YES24 Open API](https://developers.yes24.com/) 검색 결과(서지·상품 링크). 소개 글은 넣지 않았습니다. 다시 만들기: `pnpm snapshot:books`·`snapshot:yes24`·`snapshot:expansion`(YES24 키 필요)
- **표지**: 표지 그림 파일은 저장소에 넣지 않습니다. YES24 표지 주소만 "표지: YES24" 표기·상품 링크와 함께 링크하고, 표지가 없거나 오프라인·데모에서 그림을 받지 못하면 R0가 그리는 생성 표지(분류·분야 색, ISBN마다 다른 무늬, 제목·저자)로 대신해 오프라인에서도 책이 구별됩니다. Open Library·Cover Art Archive 표지는 재배포 허락이 없어 넣지 않았습니다(`docs/offline.md`)
- **디자인 레퍼런스**: [stanza27.com](https://stanza27.com/)(Luca Mattiuzzo) — 사용 허락을 받아 연출을 따랐고, 사이트의 코드·이미지·글꼴 파일·문구는 쓰지 않았습니다
- 이용자 이름·이메일·대출 기록은 모두 가상 데이터입니다
