# 외부 연동

모든 외부 연동은 없거나 닿지 않아도 화면이 떠야 합니다(`docs/offline.md`). 비밀값은 이름만 적고 값은 `.env`에 둡니다.

| 연동                     | 용도                                                                                     | 설정                                                                                                 | 없을 때                                       |
| ------------------------ | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| YES24 Open API           | 어드민 도서 들이기 검색, 표지·상품 링크(`apps/api/src/yes24.ts`)                         | `YES24_API_KEY`(서버만)                                                                              | 서지 스냅숏으로 대신. 장애·시간 초과도 스냅숏 |
| Open Library·MusicBrainz | 서지 스냅숏 원본(CC0). `pnpm snapshot:books`·`snapshot:expansion`으로 만들어 저장소에 둠 | 없음(스냅숏을 만들 때만 네트워크)                                                                    | 실행 중에는 쓰지 않음                         |
| PostgreSQL               | 서버 DB(`apps/api/src/db.ts`)                                                            | `DATABASE_URL`                                                                                       | 비우거나 3초 안에 닿지 않으면 PGlite로 대신   |
| S3 호환 저장소           | 표지·대화 사진(`apps/api/src/storage.ts`)                                                | `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL` | 로컬 `.data/uploads`에 저장                   |
| SMTP(nodemailer)         | 예약 도착 메일(`apps/api/src/mail.ts`)                                                   | `SMTP_URL`, `MAIL_FROM`                                                                              | 보내지 않고 로그에만 남김                     |
| Firebase Cloud Messaging | 앱 푸시                                                                                  | 앱 빌드의 `--dart-define R0_FIREBASE_*`(모두 있을 때만)                                              | 푸시 꺼짐                                     |
| Sentry                   | 웹 오류 수집(`packages/web-kit/src/monitoring.ts`)                                       | `VITE_SENTRY_DSN`                                                                                    | 불러오지 않음. 닿지 않아도 화면 영향 없음     |
| web-vitals               | 웹 성능 지표                                                                             | 없음                                                                                                 | —                                             |

## 인증 연동

앱의 도서관 계정 로그인은 `flutter_web_auth_2`와 서버의 `/oauth/authorize`(PKCE)로 이뤄지고 토큰은 `flutter_secure_storage`에 둡니다. 웹 세션은 zod/mini로 검증해 읽습니다. 자세한 경로는 `docs/API.md`.

## 표지 그림

재배포가 허락된 표지가 없어 저장소에 넣지 않습니다. YES24 표지는 출처 표기("표지: YES24")와 상품 링크와 함께 링크만 하고, 없거나 받지 못하면 책마다 다른 생성 표지(`coverDesign`)를 씁니다.
