# 운영 런북

공개 데모(서버 없이 브라우저 안 데모 백엔드로 동작)와, 직접 띄우는 API 서버(`apps/api`)를 함께 다룹니다.

## 확인할 곳

- 배포 상태: Cloudflare Pages `r0-search-ryushin01`·`r0-admin-ryushin01`, GitHub Actions(`CI`, `Deploy`, `Pages`)
- 오류 수집: 웹은 Sentry(`VITE_SENTRY_DSN`을 설정한 배포만), 앱은 Firebase 콘솔의 Crashlytics(`R0_FIREBASE_*`를 넣은 안드로이드·iOS 배포 빌드만)
- API 서버: `GET /api/health`(상태·시각), `GET /api/status`(DB 종류·대체 여부·저장소·YES24 키 유무·데모 여부)

## 심각도

| 등급  | 정의                            | 목표        | 예시                           |
| ----- | ------------------------------- | ----------- | ------------------------------ |
| SEV-1 | 화면 축 하나가 전혀 열리지 않음 | 즉시        | 배포 뒤 빈 화면, 주소 5xx      |
| SEV-2 | 주요 기능 일부 오류, 우회 가능  | 1시간       | 검색 결과 오류, 대출·반납 실패 |
| SEV-3 | 사소한 화면 깨짐                | 다음 릴리스 | 특정 화면 너비의 정렬 어긋남   |

## 대응 절차

1. 영향 확인: 세 주소(검색 https://r0-search-ryushin01.pages.dev/ · 어드민 https://r0-admin-ryushin01.pages.dev/ · 앱 https://ryushin01.github.io/R0/)가 200인지, 최근 배포 시각과 발생 시각이 맞는지 봅니다
2. 배포 직후 문제면 코드 수정보다 롤백이 먼저입니다(`DEPLOYMENT.md`의 롤백)
3. 원인을 로컬에서 재현합니다. 버그는 실패하는 테스트를 먼저 넣고 고칩니다

## 자주 겪는 상황

- **API 서버에 닿지 않음**: 웹은 2.5초 안에 응답이 없으면 브라우저 안 데모 백엔드로 대신하고 안내(`role="status"`)를 보입니다. 서버를 쓰는 배포라면 `/api/health`와 `CORS_ORIGINS`에 웹 주소가 들어 있는지 확인합니다
- **PostgreSQL 연결 실패**: 서버는 `DATABASE_URL`이 비었거나 3초 안에 닿지 않으면 PGlite로 대신합니다. `/api/status`의 `dbFallback`이 `true`면 대체 중이므로 `DATABASE_URL`과 DB 상태를 확인합니다(PGlite를 파일로 남기려면 `PGLITE_DATA_DIR`)
- **재시작 뒤 로그인이 풀림**: `JWT_SECRET`이 비어 실행마다 새로 만들어서입니다. 32자 이상 값을 설정합니다
- **표지·사진이 안 보임**: 저장소 설정(`S3_*`)이 맞는지, 비우면 `.data/uploads`에 저장되는지 확인합니다. YES24 표지는 링크라 닿지 않으면 생성 표지로 대신합니다
- **YES24 검색이 스냅숏으로만 나옴**: `YES24_API_KEY`가 없거나 장애·시간 초과입니다(정상 대체 동작)
- **main CI의 Lighthouse 실패**: 공유 실행기의 측정 흔들림일 수 있어 `numberOfRuns`를 3으로 두었습니다. 점수가 계속 낮으면 로컬에서 `VITE_DEMO_MODE=1 pnpm build` 뒤 `pnpm lhci`로 재현합니다
- **시각 회귀 실패**: 기준 이미지는 Linux 기준입니다. `pnpm visual:docker`로 비교하고, 의도한 변경이면 `pnpm visual:update`로 다시 만듭니다(`docs/quality.md`)
- **배포 실패**: `gh run list -w deploy.yml`로 원인을 보고, 급하면 이 Mac에서 `wrangler pages deploy`로 직접 올립니다(AGENTS.md 배포 절)

## 푸시가 안 갈 때

1. API 서버 로그를 봅니다. `푸시(보내지 않음)`이면 `FCM_PROJECT_ID`·`FCM_CLIENT_EMAIL`·`FCM_PRIVATE_KEY`가 빠진 것입니다(일부만 있으면 시작할 때 따로 알림)
2. `접근 토큰을 받지 못했습니다`나 키 형식 오류면 서비스 계정 키(줄바꿈 `\n`, 지워진 키인지)와 서버 시계를 확인합니다
3. `FCM 403`은 권한·API 사용 설정·앱과 서버의 프로젝트가 같은지, `429`·`503`은 한도·일시 오류입니다(다시 보내지 않고 기기도 지우지 않음)
4. 로그가 없으면 그 이용자의 기기가 없는 것입니다(`devices` 표). 앱 정보 화면의 푸시 상태(알림 권한, 설정 유무)를 보고 다시 로그인해 등록합니다
5. 보냈는데 안 보이면 앱이 화면에 떠 있는지(앞에 있을 때는 알림 표시를 하지 않음), iOS는 APNs 키와 Push Notifications 권한을 확인합니다

## 사후 분석

SEV-1·2는 복구 뒤 48시간 안에 발생·복구 시각, 근본 원인, 재발 방지(테스트·린트·CI 보강)를 PR 본문이나 `CHANGELOG.md`에 남깁니다.
