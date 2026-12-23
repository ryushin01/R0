# 개발 가이드

시작 명령과 검사 표는 `AGENTS.md` 3·4절, 품질 검사 세부는 `docs/quality.md`에 있습니다. 여기에는 작업 흐름과 자주 겪는 문제를 둡니다.

## 브랜치·커밋·PR

- GitHub Flow: `main`에 직접 커밋·푸시하지 않고 `feat/…`·`fix/…`·`docs/…`·`chore/…` 브랜치 → PR → 검사 통과 → squash 병합
- 커밋은 Conventional Commits `<타입>: <한국어 요약>`. 버전을 올린 PR 제목에만 `(x.y.z)`를 붙입니다
- 변경은 `CHANGELOG.md`의 `[Unreleased]`에 모았다가 릴리스 PR에서 버전을 붙입니다(Keep a Changelog, SemVer)
- PR 본문은 `.github/PULL_REQUEST_TEMPLATE.md`를 따릅니다. 버그를 고치면 고치기 전에 실패하는 테스트를 먼저 넣습니다

## 커밋 전 검사(husky + lint-staged)

`pnpm install`이 `prepare`로 husky를 설치하고, 커밋할 때 `.husky/pre-commit`이 `lint-staged`를 돌립니다(`lint-staged.config.mjs`). 바뀐 파일에만 Prettier를, TS·JS 파일에는 소속 패키지의 ESLint(`--fix`, 경고 0)를 돌립니다. CI(`CI` 환경 변수)나 `.git`이 없는 곳에서는 설치가 실패하지 않으며 `HUSKY=0`으로 끌 수 있습니다. `--no-verify`로 우회하지 않습니다.

## 푸시 전

`pnpm check`(CI와 같은 검사, 단계별 `static`·`build`·`e2e`·`lighthouse`·`flutter`)를 통과시킵니다. 번들·Lighthouse·커버리지 기준은 낮추지 않습니다.

## Firebase를 로컬에서 켜고 시험하기

- 키 없이 되는 것: `pnpm --filter @r0/api test`(가짜 `fetch`와 시험용 RSA 키로 발송·기기 삭제), `flutter test`(켜짐/꺼짐 조건). 실제 네트워크를 부르지 않습니다
- 실제로 켜기: `apps/api/.env`에 `FCM_PROJECT_ID`·`FCM_CLIENT_EMAIL`·`FCM_PRIVATE_KEY`를 넣고 `pnpm dev:api`. 앱은 `flutter run --release --dart-define=R0_API_URL=… --dart-define=R0_FIREBASE_API_KEY=… --dart-define=R0_FIREBASE_APP_ID=… --dart-define=R0_FIREBASE_SENDER_ID=… --dart-define=R0_FIREBASE_PROJECT_ID=…`. 디버그 빌드는 푸시만 되고 오류 수집은 꺼집니다
- 안드로이드 빌드는 JDK 17 이상이 필요합니다(`JAVA_HOME`)

## 문제 해결

- **Node 버전**: `.node-version`(24)을 씁니다. 맞지 않으면 설치·실행이 실패합니다
- **`pnpm install` 뒤 훅이 안 걸림**: `git config core.hooksPath`가 `.husky`인지 확인하고, 아니면 `pnpm run prepare`
- **시각 회귀가 macOS에서 건너뛰어짐**: 기준 이미지가 Linux 기준이라서입니다. `pnpm visual:docker`(Docker·colima, 저장소가 Docker 공유 경로 아래여야 함)
- **웹을 띄웠는데 서버가 없음**: `pnpm dev:search`는 서버 없이 브라우저 안 데모 백엔드로 동작합니다. 서버와 붙이려면 `VITE_API_URL=http://127.0.0.1:4000`
- **MSW를 올린 뒤 워커 파일 검사 실패**: `pnpm --filter @r0/demo msw:init`으로 두 웹의 `public/mockServiceWorker.js`를 다시 만듭니다(`msw-worker-sync.test.ts`)
- **앱 시드가 오래됨**: `pnpm --filter @r0/core export:mobile-seed`로 `assets/demo/seed.json`을 다시 만듭니다
