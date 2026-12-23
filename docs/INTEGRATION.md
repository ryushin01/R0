# 외부 연동

모든 외부 연동은 없거나 닿지 않아도 화면이 떠야 합니다(`docs/offline.md`). 비밀값은 이름만 적고 값은 `.env`에 둡니다.

| 연동                     | 용도                                                                                     | 설정                                                                                                 | 없을 때                                       |
| ------------------------ | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| YES24 Open API           | 어드민 도서 들이기 검색, 표지·상품 링크(`apps/api/src/yes24.ts`)                         | `YES24_API_KEY`(서버만)                                                                              | 서지 스냅숏으로 대신. 장애·시간 초과도 스냅숏 |
| Open Library·MusicBrainz | 서지 스냅숏 원본(CC0). `pnpm snapshot:books`·`snapshot:expansion`으로 만들어 저장소에 둠 | 없음(스냅숏을 만들 때만 네트워크)                                                                    | 실행 중에는 쓰지 않음                         |
| PostgreSQL               | 서버 DB(`apps/api/src/db.ts`)                                                            | `DATABASE_URL`                                                                                       | 비우거나 3초 안에 닿지 않으면 PGlite로 대신   |
| S3 호환 저장소           | 표지·대화 사진(`apps/api/src/storage.ts`)                                                | `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL` | 로컬 `.data/uploads`에 저장                   |
| SMTP(nodemailer)         | 예약 도착 메일(`apps/api/src/mail.ts`)                                                   | `SMTP_URL`, `MAIL_FROM`                                                                              | 보내지 않고 로그에만 남김                     |
| Firebase Cloud Messaging | 예약 도착 푸시(`apps/api/src/push.ts`, 앱 `push_service.dart`)                           | 서버 `FCM_*` 셋, 앱 `--dart-define R0_FIREBASE_*`(각각 모두 있을 때만)                               | 보내지 않고 로그에만 남김, 앱 푸시 꺼짐       |
| Firebase Crashlytics     | 앱 오류 수집(`apps/mobile/lib/services/crash_service.dart`)                              | 앱 빌드의 `--dart-define R0_FIREBASE_*`(안드로이드·iOS 배포 빌드만)                                  | 수집 꺼짐                                     |
| Sentry                   | 웹 오류 수집(`packages/web-kit/src/monitoring.ts`)                                       | `VITE_SENTRY_DSN`                                                                                    | 불러오지 않음. 닿지 않아도 화면 영향 없음     |
| web-vitals               | 웹 성능 지표                                                                             | 없음                                                                                                 | —                                             |

## Firebase

실제 Firebase 프로젝트 키로는 아직 확인하지 않았습니다(서버는 가짜 응답 시험, 앱은 빌드·분석·단위 시험까지).

### 서버 푸시(FCM HTTP v1)

1. 서비스 계정 JWT(RS256)를 `https://oauth2.googleapis.com/token`에 보내 접근 토큰을 받고 만료 1분 전까지 다시 씁니다
2. 기기마다 `POST https://fcm.googleapis.com/v1/projects/<project_id>/messages:send`에 `{ message: { fid, notification } }`를 보냅니다(시간 제한 5초, 다시 시도하지 않음). 앱의 `register()`가 주는 값이 설치 ID(FID)라 `token`(지원 종료 예정)이 아니라 `fid`를 씁니다
3. 404 `UNREGISTERED`인 기기만 지웁니다

### Crashlytics

`FlutterError.onError`와 `PlatformDispatcher.instance.onError`를 이어 보냅니다(이전 처리기도 그대로 부름). 매니페스트·`Info.plist`에서 자동 수집을 끄고, 조건이 맞을 때만 Dart가 켭니다. 매핑 파일·dSYM은 올리지 않아 난독화된 네이티브 호출 경로는 읽기 어려울 수 있습니다.

### 콘솔 준비 순서(유신)

1. Firebase 콘솔에서 프로젝트 만들기(Analytics는 끔)
2. 앱 등록: 안드로이드 `dev.ryushin01.r0`, iOS는 Xcode의 Runner 번들 ID. 화면의 API 키·앱 ID·보낸 사람 ID·프로젝트 ID를 `R0_FIREBASE_*`로 씁니다(설정 파일은 내려받지 않아도 됨)
3. Cloud Messaging API(V1)가 켜져 있는지 확인
4. 프로젝트 설정 → 서비스 계정 → 새 비공개 키. JSON의 `project_id`·`client_email`·`private_key`를 API 서버의 `FCM_PROJECT_ID`·`FCM_CLIENT_EMAIL`·`FCM_PRIVATE_KEY`에 넣고(줄바꿈은 `\n` 그대로) JSON은 저장소 밖에 둡니다
5. Crashlytics 메뉴에서 사용 설정
6. iOS: Apple 개발자 계정에서 APNs 키를 만들어 콘솔의 Cloud Messaging에 올리고, Xcode Runner에 Push Notifications 권한을 더합니다
7. 확인: 설정을 넣은 배포 빌드로 실제 기기에서 로그인 → 알림 허용 → 예약한 책 반납 → 알림 수신. 오류 보고는 콘솔 Crashlytics에서 확인

## 인증 연동

앱의 도서관 계정 로그인은 `flutter_web_auth_2`와 서버의 `/oauth/authorize`(PKCE)로 이뤄지고 토큰은 `flutter_secure_storage`에 둡니다. 웹 세션은 zod/mini로 검증해 읽습니다. 자세한 경로는 `docs/API.md`.

## 표지 그림

재배포가 허락된 표지가 없어 저장소에 넣지 않습니다. YES24 표지는 출처 표기("표지: YES24")와 상품 링크와 함께 링크만 하고, 없거나 받지 못하면 책마다 다른 생성 표지(`coverDesign`)를 씁니다.
