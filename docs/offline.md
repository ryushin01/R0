# 오프라인 동작과 대체 방식

포트폴리오 데모라 외부 API·서버·DB가 끊겨도 화면이 비거나 깨지지 않아야 합니다. `.env` 없이 clone → install → dev/build만으로 세 화면 축이 시드·스냅숏 데이터로 뜹니다.

| 의존                       | 닿지 않을 때                                                            | 안내                                               |
| -------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------- |
| API 서버(`VITE_API_URL`)   | 2.5초 안에 `/api/health`가 답하지 않으면 브라우저 안 데모 백엔드로      | 웹: `role="status"` 띠 "오프라인 데이터로 표시 중" |
| PostgreSQL(`DATABASE_URL`) | 3초 안에 연결되지 않으면 서버가 PGlite(메모리나 `PGLITE_DATA_DIR`)로    | `/api/status`의 `dbFallback: true`                 |
| YES24 Open API             | 키가 없거나 4초 안에 답하지 않으면 Open Library 스냅숏으로              | 어드민 도서 들이기의 경고 안내                     |
| S3 호환 저장소             | 설정이 없거나 실패하면 `.data/uploads`(로컬)에 저장                     | 서버 로그                                          |
| 메일(SMTP)                 | 설정이 없으면 보내지 않고 로그에만 남김                                 | 서버 로그                                          |
| Sentry                     | DSN이 있을 때만 불러옴, 실패해도 화면 영향 없음                         | —                                                  |
| Firebase 푸시(앱)          | `R0_FIREBASE_*`가 없거나 준비에 실패하면 꺼짐                           | 앱 정보 화면의 푸시 상태                           |
| Firebase 푸시(서버, FCM)   | `FCM_*`가 없으면 보내지 않음. 닿지 않으면 5초 뒤 포기(예약·메일은 정상) | 서버 로그                                          |
| Crashlytics(앱)            | 설정이 없으면 꺼짐. 닿지 않으면 SDK가 기기에 두었다가 뒤에 보냄         | —                                                  |
| 글꼴·로고                  | 모두 저장소(npm 의존성·브랜드 폴더)에서 빌드에 포함                     | —                                                  |
| 표지 그림(YES24 이미지)    | 받지 못하면(오프라인·차단) 책마다 다른 생성 표지로 대신. 그림 파일 없음 | 표지 자리의 생성 표지(`「제목」 생성 표지`)        |

## 표지

- 표지 그림 파일은 저장소에 넣지 않습니다. 2026-11-27에 라이선스를 확인했고 넣을 수 있는 표지가 없습니다. YES24 표지도 링크만 합니다.
  - Open Library: 서지 데이터만 CC0, 표지는 재배포 허락 없음("The covers API is intended for displaying covers on public facing websites and not for bulk download")
  - Cover Art Archive(MusicBrainz): "All images are copyrighted by their respective copyright owners"
- 대신 **생성 표지**를 그립니다(`coverDesign`, `packages/domain/src/cover.ts`).
  - 바탕: 분류(KDC) 색을 분야(장르)마다 정해진 만큼 옮긴 색
  - 무늬와 무늬 색: ISBN 해시(FNV-1a의 위쪽 비트)로 고름(줄·고리·격자·물결·띠·점 6가지 × 자리 4 × 기울기 8)
  - 서지 스냅숏 481종(장서 467종 + 도서 들이기 후보 14종) 중 같은 분야 안에서 모양이 겹치는 경우는 1% 미만이고, 제목·저자 글자가 함께 들어가 오프라인에서도 책이 구별됩니다.
- 웹은 `BookCover`(`@r0/ui`)가 SVG로, 앱은 `BookCover`(`apps/mobile/lib/ui/widgets/book_cover.dart`)가 `CustomPainter`로 같은 계산(`cover_design.dart`, 두 테스트가 같은 기준 값을 확인)을 그립니다. 글자 아래는 어둡게 눌러 대비를 지킵니다.

## 데모 백엔드(웹)

- `packages/demo`: PGlite를 Web Worker에서 띄우고(IndexedDB에 저장), `@r0/core` 라우터를 MSW로 HTTP·WebSocket에 이어 붙입니다. 서버와 같은 업무 코드가 돕니다.
- 시드는 '지금'을 기준으로 대출·연체·예약·대화를 만들고, 한 번의 SQL 묶음으로 넣어 첫 화면을 빨리 띄웁니다.
- 화면 위 '데이터 초기화'가 IndexedDB를 지우고 처음 상태로 되돌립니다. 검색 웹과 어드민 웹은 주소(origin)가 달라 데모 데이터가 따로입니다.

## 검사

- `pnpm e2e`의 `offline` 프로젝트: localhost 밖 요청을 모두 막고 아래를 확인합니다. 서버 주소가 닿지 않는 빌드(4183)와 배포와 같은 CSP로 띄운 빌드(4190)도 봅니다.
  - 검색 웹이 내용과 함께 뜨는지: 첫 화면 분류·장르 서가, 검색·분류·분야·대출 가능 필터, 음반·초성 검색, 상세, 로그인·내 서재 대출·연장, 예약, 없는 주소
  - 어드민이 내용과 함께 뜨는지: 로그인·대시보드, 대출·반납 데스크, 대출·예약·장서·이용자·소식 목록, 장서 상세, 도서 들이기, 사서 문의 대화
  - 화면마다 axe 위반과 표지 말고 바깥 요청이 0건인지, 화면별 영문 글꼴(Signika·Overpass)이 실렸는지
  - 보이는 표지가 모두 생성 표지로 바뀌었는지(깨진 그림 0, 같은 분야 책끼리 무늬가 다름)
- `mobile` 프로젝트(Flutter 웹 빌드가 있을 때): 바깥을 막은 채 데모 안내 → 피드 → 내 서재 → 검색 → 상세(생성 표지) → 대화가 뜨는지 확인합니다.
- `apps/api` 테스트: 닿지 않는 `DATABASE_URL`과 실패하는 YES24 호출에서 PGlite·스냅숏으로 대신하는지 확인합니다.
