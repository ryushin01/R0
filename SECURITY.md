# 보안 정책

## 취약점 제보

공개 이슈나 PR에 취약점 내용을 적지 말고, 저장소의 **Security 탭 → Report a vulnerability**(GitHub 비공개 취약점 신고)로 알려 주세요.

- 포함할 내용: 영향받는 화면 축(검색 웹·어드민 웹·앱·API)과 경로, 재현 단계, 예상 영향
- 확인 회신은 영업일 기준 3일 안을 목표로 하고, 고쳐진 버전을 낼 때까지 비공개로 다룹니다
- 지원 버전은 최신 릴리스입니다(`CHANGELOG.md`)

## 비밀값과 환경 변수

- 비밀값(`JWT_SECRET`, `YES24_API_KEY`, `S3_SECRET_ACCESS_KEY`, `SMTP_URL`, `DATABASE_URL`, `FCM_PRIVATE_KEY`)은 API 서버(`apps/api`)에만 둡니다. 이름과 설명은 `apps/api/.env.example`에 있고 값은 `.env`에 적고 커밋하지 않습니다
- 웹은 `VITE_*` 변수만 읽으며 비밀값을 넣지 않습니다(번들에 그대로 들어감). `VITE_SENTRY_DSN`은 오류 수집 주소라 공개되어도 되는 값입니다
- `R0_DEMO`는 공개 비밀번호의 데모 계정으로 로그인하게 하므로 운영 서버에 켜지 않습니다. 데모 토큰 비밀값(`packages/demo`)은 브라우저 안에서만 쓰는 공개 값입니다
- 공개 데모에는 실제 DB 접속 정보·유료 키·`.env` 값을 넣지 않습니다

## Firebase(푸시·오류 수집)

- 서비스 계정 키는 API 서버의 `FCM_PROJECT_ID`·`FCM_CLIENT_EMAIL`·`FCM_PRIVATE_KEY`에만 둡니다. 내려받은 키 JSON은 저장소 밖에 두고 앱·웹에 넣지 않습니다. 새면 콘솔에서 그 키를 지우고 새로 만듭니다
- `R0_FIREBASE_*`는 앱에 들어가는 공개 식별 값이며 서버 비밀값이 아닙니다(콘솔의 API 키 제한을 권장)
- 서버 로그에 기기 ID·서비스 계정 키·접근 토큰을 남기지 않습니다
- 푸시 본문에는 책 제목과 보관 기한만 넣고 이용자 이름·이메일은 넣지 않습니다
- 오류 수집에 **보내는 것**: 오류 종류와 문구, 호출 경로, Crashlytics SDK가 자동으로 붙이는 기기·운영체제·앱 버전 정보와 설치 식별자
- **보내지 않는 것**: 이용자 ID·이름·이메일·이용증(`setUserIdentifier`·사용자 정의 키·로그를 쓰지 않음). 오류 문구의 주소 쿼리(WebSocket 접속 토큰 포함)·`Bearer` 값·이메일은 지우고 보냅니다. 문구에 섞인 그 밖의 글(책 제목 등)까지 걸러 내지는 못합니다
- 로그아웃하면 앱이 그 기기의 서버 등록을 지우고(`DELETE /api/me/devices`, 본인 것만) FCM 등록을 해제합니다. 로그인이 만료된 채 앱을 켜면 FCM 등록만 해제하고, 서버에 남은 등록은 다음 발송 때 지웁니다
- 알려진 한계: 해제 요청이 모두 실패했거나(오프라인 등) 앱을 켜지 않은 채 로그인이 만료된 기기에는, 다음에 앱을 켜 FCM 해제를 다시 할 때까지 앞 이용자의 예약 알림이 갈 수 있습니다

## 인증과 입력 검증

- API는 `packages/core`의 경로 표에서 권한을 `member`·`librarian`으로 나눠 검사합니다. 토큰은 jose로 서명하며, 앱 로그인은 OAuth 인가 코드 + PKCE(`/oauth/authorize`)입니다
- 로그인 경로(`/api/auth/:kind`)는 1분에 20번으로 속도를 제한합니다(`@fastify/rate-limit`)
- 외부 입력(HTTP 본문·쿼리, DB 행, YES24·Open Library 응답, WebSocket 메시지, 저장소의 세션)은 zod/mini로 검증합니다
- 업로드는 한 번에 파일 1개, 8 MB까지 받고 sharp로 줄인 WebP로 저장합니다

## 브라우저 보안 헤더

`apps/search/public/_headers`·`apps/admin/public/_headers`(Cloudflare Pages)가 CSP(`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'` 등), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, HSTS, `Cross-Origin-Opener-Policy`를 보냅니다. Playwright E2E가 CSP를 검사합니다.

## 의존성

- `pnpm audit`가 `pnpm check static`(CI의 `static` 작업)에 들어 있습니다
- 개발 도구의 하위 의존성 취약점은 `pnpm-workspace.yaml`의 `overrides`로 고칩니다
- Dependabot 알림과 PR은 ryushin01 커밋으로 다시 만들어 병합합니다
