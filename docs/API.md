# API

`apps/api`(Fastify 5)가 `packages/core`의 경로 표(`createRouter`)를 `/api/*`로 노출합니다. 같은 경로 표를 브라우저 데모(`packages/demo`, MSW)도 씁니다. 경로·권한의 원본은 `packages/core/src/router.ts`, 요청·응답 스키마는 `packages/domain`(zod/mini)입니다.

## 인증

- `Authorization: Bearer <토큰>`. 토큰은 `POST /api/auth/patron`(이용증·비밀번호), `/api/auth/librarian`, `/api/auth/demo`(`R0_DEMO`일 때)로 받습니다
- 권한은 공개 · `member`(로그인한 이용자) · `librarian`(사서) 세 가지입니다
- 앱 로그인은 PKCE입니다: `GET·POST /oauth/authorize`(로그인 화면) → `POST /api/auth/authorize` → `POST /api/auth/token`
- 로그인 경로(`/api/auth/:kind`)는 1분에 20번으로 속도를 제한합니다

## 오류

`DomainError`가 한국어 메시지와 함께 HTTP 상태로 바뀝니다: `bad_request` 400 · `unauthorized` 401 · `forbidden` 403 · `not_found` 404 · `conflict` 409 · `unavailable` 503. 입력 검증 오류는 `fields`로 칸별 메시지를 줍니다.

## 공개 경로

| 메서드·경로                                            | 내용                                                                                                       |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `GET /api/health`                                      | 상태와 데모 여부, 서버 시각                                                                                |
| `GET /api/status`                                      | DB 종류(PostgreSQL·PGlite)·대체 여부, 저장소 종류, YES24 키 유무, 데모 여부(API 서버만)                    |
| `GET /api/books`                                       | 검색. `q`, `kind`, `kdc`(쉼표 목록), `category`, `yearFrom`, `yearTo`, `available`, `sort`, `page`, `size` |
| `GET /api/books/:id`, `/api/books/:id/related`         | 책 상세(복본·청구기호·위치), 같은 저자·분야의 책                                                           |
| `GET /api/new-arrivals`, `GET /api/feed`               | 신착 도서, 도서관 소식                                                                                     |
| `POST /api/auth/patron·librarian·demo·authorize·token` | 로그인                                                                                                     |

## 이용자(`member`) 경로

`GET /api/me`, `GET /api/me/loans`, `POST /api/me/loans/:id/renew`, `GET /api/me/reservations`, `POST /api/reservations`, `DELETE /api/reservations/:id`, `GET·POST /api/me/messages`, `POST /api/me/messages/read`, `POST·DELETE /api/me/devices`(푸시 기기 등록·삭제)

### 기기 등록과 삭제

- `POST /api/me/devices` 본문 `{ token, platform }`: `token`은 10~4096자(앱은 Firebase 설치 ID를 넣음), `platform`은 `android`·`ios`·`web`. 같은 `token`이 다시 오면 주인과 플랫폼만 바꿉니다
- `DELETE /api/me/devices` 본문 `{ token }`: 로그아웃할 때 그 기기의 등록을 지웁니다. 본인 소유만 지워지고, 남의 토큰이나 없는 토큰은 무시한 채 같은 `{ ok: true }`를 답합니다
- 푸시를 보낼 때 FCM이 404 `UNREGISTERED`라고 답한 기기만 서버가 지우고, 권한·한도·일시 오류로는 지우지 않습니다.

## 사서(`librarian`) 경로(`/api/admin/*`)

`stats` · `checkout`·`checkin` · `loans`(+`/:id/renew`) · `reservations`(+`DELETE /:id`) · `patrons`(+`/:id`, `/:id/lift`) · `catalog` · `books`(+`/:id/copies`, `PUT /:id/cover`) · `PATCH copies/:id` · `threads`(+`/:patronId/messages`, `/read`) · `feed`(`POST`, `DELETE /:id`)

## 업로드

`POST /api/uploads?kind=cover|chat` — 로그인 필요, PNG·JPEG·WebP·GIF 한 개(8 MB까지). sharp로 줄인 WebP(표지 600px, 대화 사진 1200px)로 저장하고 `{ url }`을 돌려줍니다. `kind=cover`는 사서만 됩니다.

## 실시간

`GET /ws?token=<토큰>`(WebSocket). 접속하면 `{ type: "ready", role }`를 보내고, 서버는 `message.new`·`thread.read` 이벤트를 이용자와 사서에게 보냅니다. 주고받는 메시지는 `clientEventSchema`·`ServerEvent`(`packages/domain`)로 검증합니다.
