# R0 — 에이전트 작업 안내

R0(Read Zero)는 도서관 장서 관리 서비스입니다. 자세한 내용은 `README.md`, `CHANGELOG.md`, `docs/`에 있습니다.

## 1. 프로젝트 개요

- 화면 축: 유저 앱(Flutter) · 도서관 내부 검색 웹 · 도서관 어드민 웹(앞의 두 웹과 앱은 다음 PR에서 더함)
- 지금 있는 것: API 서버(`apps/api`), 업무 로직(`packages/core`), 계약·규칙·도서 스냅숏(`packages/domain`)

## 2. 기술 스택과 구조

- pnpm workspaces + Turborepo, Node.js 24 이상(`.node-version`), TypeScript 6.0(strict)
- `packages/domain`: zod/mini 스키마(API·토큰·실시간 메시지), KDC 분류·청구기호, 이용 규칙(`RULES`), Open Library(CC0) 서지 스냅숏(`src/snapshot/books.json`, `pnpm snapshot:books`로 다시 만듦)
- `packages/core`: SQL 업무 로직(검색·대출·반납·예약·대화·통계·로그인)과 경로 표(`createRouter`). DB는 `Db` 인터페이스로 받아 PostgreSQL과 PGlite에서 똑같이 돕니다. 서버와 브라우저 데모가 함께 쓰므로 Node 전용 API를 쓰지 않습니다(Web Crypto, jose).
- `apps/api`: Fastify 5. 경로는 core 라우터에 맡기고 업로드(sharp→WebP, S3 호환 저장소/로컬), WebSocket(`ws`, `/ws`), 앱 로그인 화면(`/oauth/authorize`, PKCE), 메일(nodemailer)만 더합니다. 빌드 없이 `node src/server.ts`(타입 제거 실행)로 돕니다.

## 3. 설치·개발 명령

- `pnpm install` → `pnpm dev:api`(http://127.0.0.1:4000, `.env` 없이 PGlite 메모리 + 시드)
- 환경 변수 이름은 `apps/api/.env.example`에 있습니다. 비밀값은 `.env`에만 두고 커밋하지 않습니다.

## 4. 검사·테스트 명령

| 명령                              | 내용                                        |
| --------------------------------- | ------------------------------------------- |
| `pnpm lint` / `pnpm format:check` | ESLint(경고 0) / Prettier                   |
| `pnpm typecheck`                  | `tsc --noEmit`                              |
| `pnpm test`                       | Vitest(core는 PGlite 메모리 DB로 업무 흐름) |

- CI: `.github/workflows/ci.yml`(push main·pull_request)

## 5. 코드 스타일

- Prettier(너비 100). ESLint는 typescript-eslint strict + simple-import-sort, `as` 단언(`as const` 제외)·`any`·non-null 단언 금지(`packages/config/eslint.mjs`).
- 외부 입력(HTTP 본문, 쿼리, DB 행, 외부 API 응답, WebSocket 메시지)은 zod/mini로 검증합니다.
- 화면 문구·오류 메시지·주석·문서는 한국어로 씁니다.

## 6. Git·PR

- GitHub Flow. `main`에 직접 커밋·푸시하지 않고 `feat/…` 등 브랜치 → PR → 검사 통과 → squash 병합.
- 커밋: Conventional Commits `<타입>: <한국어 요약>`. 작성자는 `ryushin0 <141554987+ryushin01@users.noreply.github.com>`, 백엔드 저장소라 본문 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` 한 줄만 넣습니다.
- 변경 기록: Keep a Changelog(`CHANGELOG.md`), 릴리스 전 변경은 `[Unreleased]`에 적습니다.

## 7. 공통 규칙

규칙은 3계층입니다. 1층 전역(`~/.claude/CLAUDE.md`) → 2층 ryushin01 공통(`~/Documents/GitHub/CLAUDE.md`, Claude Code만 읽음) → 3층 이 파일. 충돌하면 이 파일이 우선합니다.

- 답변·커밋·PR·문서는 한국어로 씁니다. 허락을 묻지 않고 끝까지 진행한 뒤 한 번에 보고합니다.
- 비용·비밀값 생성·디자인 결정·되돌리기 어려운 일은 진행 전에 보고하고 결정을 받습니다.
- 공개 데모에 실제 DB 접속 정보·유료 API 키·`.env` 값을 넣지 않습니다.
