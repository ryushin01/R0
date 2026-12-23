# R0 이용자 앱(Flutter)

R0 도서관의 이용자 앱입니다. 하단 메뉴로 피드·검색·내 서재·대화·정보를 오갑니다. 저장소 전체 안내는 루트 `README.md`에 있습니다.

## 실행

```bash
flutter pub get
flutter run -d chrome --dart-define=R0_DEMO=true            # 앱에 든 데모 데이터
flutter run --dart-define=R0_API_URL=http://10.0.2.2:4000   # 로컬 API 서버(안드로이드 에뮬레이터)
```

- `R0_API_URL`이 없거나 서버가 2.5초 안에 답하지 않으면 앱에 든 시드(`assets/demo/seed.json`)로 동작하고 안내 띠를 보입니다.
- 시드는 `pnpm --filter @r0/core export:mobile-seed`로 다시 만듭니다.
- 푸시와 오류 수집은 `R0_FIREBASE_API_KEY`·`R0_FIREBASE_APP_ID`·`R0_FIREBASE_SENDER_ID`·`R0_FIREBASE_PROJECT_ID`(웹은 `R0_FIREBASE_VAPID_KEY`)를 모두 줄 때만 켜집니다. 앱 ID는 플랫폼마다 다릅니다.
- 로그아웃하면 이 기기의 푸시 등록을 서버와 FCM에서 지웁니다. 다음에 지울 수 있게 설치 ID를 `flutter_secure_storage`에 둡니다.
- 오류 수집(Crashlytics)은 안드로이드·iOS 배포 빌드만이고 웹·데모(`R0_DEMO` 또는 `R0_API_URL` 없음)·디버그에서는 끕니다.
- `google-services.json`·`GoogleService-Info.plist`는 쓰지 않습니다. 안드로이드는 Crashlytics Gradle 플러그인이 build ID를 넣어 줍니다(빼면 Firebase를 켤 때 앱이 죽음).

## 검사·빌드

```bash
dart format -l 120 lib test
flutter analyze
flutter test
flutter build web --release --base-href /R0/ --dart-define=R0_DEMO=true --no-web-resources-cdn
```

## 구조

- `lib/app`: 설정(`--dart-define`)·테마·서버 연결 정하기
- `lib/data`: 모델(응답 형식 확인)·`LibraryApi`(서버 `HttpLibraryApi`, 데모 `DemoLibraryApi`)
- `lib/services`: 로그인(flutter_web_auth_2 + PKCE, flutter_secure_storage)·Firebase 초기화·푸시·오류 수집
- `lib/controllers`: GetX 컨트롤러, `lib/ui`: 화면과 위젯(별 배경·HUD 버튼·LOG 머리글·생성 표지)
