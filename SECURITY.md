# 보안 정책

## 취약점 제보

공개 이슈나 PR에 취약점 내용을 적지 말고, 저장소의 **Security 탭 → Report a vulnerability**(GitHub 비공개 취약점 신고)로 알려 주세요.

- 포함할 내용: 영향받는 화면 축(검색 웹·어드민 웹·앱·API)과 경로, 재현 단계, 예상 영향
- 확인 회신은 영업일 기준 3일 안을 목표로 하고, 고쳐진 버전을 낼 때까지 비공개로 다룹니다
- 지원 버전은 최신 릴리스입니다(`CHANGELOG.md`)

## 비밀값과 환경 변수

- 비밀값(`JWT_SECRET`, `YES24_API_KEY`, `S3_SECRET_ACCESS_KEY`, `SMTP_URL`, `DATABASE_URL`)은 API 서버(`apps/api`)에만 둡니다. 이름과 설명은 `apps/api/.env.example`에 있고 값은 `.env`에 적고 커밋하지 않습니다
- 웹은 `VITE_*` 변수만 읽으며 비밀값을 넣지 않습니다(번들에 그대로 들어감). `VITE_SENTRY_DSN`은 오류 수집 주소라 공개되어도 되는 값입니다
- `R0_DEMO`는 공개 비밀번호의 데모 계정으로 로그인하게 하므로 운영 서버에 켜지 않습니다. 데모 토큰 비밀값(`packages/demo`)은 브라우저 안에서만 쓰는 공개 값입니다
- 공개 데모에는 실제 DB 접속 정보·유료 키·`.env` 값을 넣지 않습니다

## 인증과 입력 검증

- API는 `packages/core`의 경로 표에서 권한을 `member`·`librarian`으로 나눠 검사합니다. 토큰은 jose로 서명하며, 앱 로그인은 OAuth 인가 코드 + PKCE(`/oauth/authorize`)입니다
- 로그인 경로(`/api/auth/:kind`)는 1분에 20번으로 속도를 제한합니다(`@fastify/rate-limit`)
- 외부 입력(HTTP 본문·쿼리, DB 행, YES24·Open Library 응답, WebSocket 메시지, 저장소의 세션)은 zod/mini로 검증합니다
- 업로드는 한 번에 파일 1개, 8 MB까지 받고 sharp로 줄인 WebP로 저장합니다

## 브라우저 보안 헤더

`apps/search/public/_headers`·`apps/admin/public/_headers`(Cloudflare Pages)가 CSP(`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'` 등), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, HSTS, `Cross-Origin-Opener-Policy`를 보냅니다. Playwright E2E가 CSP를 검사합니다.

## 의존성

- `pnpm audit`가 `pnpm check static`(CI의 `check` 작업)에 들어 있습니다
- 개발 도구의 하위 의존성 취약점은 `pnpm-workspace.yaml`의 `overrides`로 고칩니다
- Dependabot 알림과 PR은 ryushin01 커밋으로 다시 만들어 병합합니다
