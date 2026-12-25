# 품질 검사

CI와 같은 검사를 `pnpm check`(`scripts/check.mjs`) 하나로 돌립니다. CI(`.github/workflows/ci.yml`)의 각 작업도 이 스크립트의 단계를 부릅니다. 유료 도구는 쓰지 않습니다.

| 단계                    | 내용                                                                        | CI 작업             |
| ----------------------- | --------------------------------------------------------------------------- | ------------------- |
| `pnpm check static`     | 보안 감사·ESLint·Steiger·Prettier·tsc·Vitest 커버리지(기준선)와 커버리지 표 | `static`            |
| `pnpm check light`      | Prettier·버전 동기화 테스트(웹 코드가 바뀌지 않은 PR)                       | `static`            |
| `pnpm check build`      | 스토리 axe(오류면 실패)·빌드(`VITE_DEMO_MODE=1`)·번들 크기 예산             | `build`(컨테이너)   |
| `pnpm check e2e`        | Playwright `web`·`web-mobile`·`offline`·`visual`·`visual-mobile`            | `e2e (1/3)`~`(3/3)` |
| `pnpm check lighthouse` | Lighthouse CI(결과는 `.lighthouseci`에 파일로만)                            | `lighthouse`        |
| `pnpm check flutter`    | `dart format`·`flutter analyze`·`flutter test --coverage`(기준선)           | `flutter`           |

CI의 필수 검사 `check`는 위 작업을 모으는 맨 끝 작업입니다. 하나라도 실패·취소되면 실패해 병합을 막고, 바뀐 경로가 없어 건너뛴 작업은 통과로 봅니다.

인자 없이 `pnpm check`는 모든 단계를 돌립니다(flutter가 없으면 앱 검사를 건너뜀).

## 커버리지

- `@vitest/coverage-v8`. 소스 전체(`src/**`, 테스트·스토리·`*.css.ts`·시작점 `main.tsx`·`server.ts` 제외)를 셉니다. 기준은 `packages/config/coverage.mjs`와 각 패키지 vitest 설정의 `thresholds`
- 로직 계층(`packages/domain`·`packages/core`·`packages/web-kit`·`apps/api`)은 줄·문장 80% 이상, 모든 패키지는 지금 값(정수로 내림) 아래로 내려가지 않습니다. 웹·서버 전체 줄과 앱(`flutter test --coverage`) 줄은 `coverage-baseline.json`
- `pnpm coverage`: 측정과 표. CI는 표를 작업 요약(`$GITHUB_STEP_SUMMARY`)에 씁니다. 값을 올렸으면 기준도 올립니다

외부 서비스(YES24·FCM) 시험은 가짜 `fetch`를 쓰며 실제 네트워크를 부르지 않습니다. Firebase 플러그인을 실제로 부르는 부분은 단위 시험 밖이라 안드로이드·iOS 빌드와 실제 기기에서 확인해야 합니다(`flutter build apk`는 `pnpm check`에 없음).

## 시각 회귀

- `e2e/tests/visual.spec.ts`: 검색 웹(첫 화면·검색 결과·상세·로그인·내 서재·404)·어드민(로그인·대시보드·장서·대출·장서 상세)을 데스크톱·모바일로, Storybook의 모든 스토리를 데스크톱으로 `toHaveScreenshot` 비교합니다. 바깥 요청(표지)은 막아 생성 표지로 고정하고, 날짜·시각 글자는 가리며, 동작 줄이기로 별 배경을 멈춥니다
- 기준 이미지(`e2e/tests/__screenshots__`)는 CI와 같은 Linux에서 만들고, macOS·Windows에서는 건너뜁니다
- 로컬에서는 `pnpm visual:docker`(비교)·`pnpm visual:update`(기준 다시 만들기)가 Playwright 공식 Docker 이미지에서 돌립니다(colima 가능). 저장소가 Docker가 공유하는 경로(colima는 기본으로 홈 아래)에 없으면 스크립트가 멈춥니다
- CI에서 기준이 없거나 다르면 실패하고 결과물(`playwright-results-*`)에 새 이미지·차이 이미지가 남습니다

## 성능

- 번들 크기(size-limit)와 Lighthouse 기준은 그대로입니다(`AGENTS.md` 4절)
- API 부하는 로컬에서만 잽니다: `pnpm bench:api`(autocannon, PGlite 메모리·데모 시드, 빈 포트). 운영 서버·DB에는 돌리지 않습니다
- 질의 성능 회귀는 단위 테스트가 막습니다
  - `packages/core/src/query-plan.test.ts`: 검색·책 상세·통계 질의를 모두 `EXPLAIN ANALYZE`해 대출·복본·예약 표를 책마다 되풀이해 훑는 계획(반복 순차 탐색으로 2,000행 넘게 읽음)이 없는지
  - `search-equivalence.test.ts`: 정렬·필터·초성 검색·패싯·대출 수 결과가 그대로인지(스냅숏)

## 접근성

- E2E가 화면마다 axe(WCAG 2.2 AA 태그)를 돌립니다: 검색 웹·어드민 모든 경로, 로그인·내 서재·예약·대화·들이기 대화상자, 좁은 화면, 오프라인 상태
- Storybook a11y는 `parameters.a11y.test = "error"`라 위반이 있으면 `pnpm test:stories`가 실패합니다

## CI 빌드 시간

- 캐시: pnpm 저장소(setup-node), `.turbo`(로컬 캐시, 원격 캐시 토큰 없음), Vite·Storybook 캐시, Flutter SDK·pub. 브라우저는 Playwright 공식 이미지에 들어 있어 내려받지 않습니다
- `concurrency`로 같은 브랜치의 이전 실행을 취소하고, 바뀐 경로로 작업을 고릅니다(앱만 바뀌면 웹 작업 생략, 웹만 바뀌면 Flutter 생략, Markdown만 바뀌면 `static`의 `pnpm check light`만)
- PR의 정적 검사는 `turbo --affected`, build 작업의 데모 빌드(`dist`)를 E2E(`E2E_PREBUILT=1`)·Lighthouse가 다시 쓰고, E2E는 세 조각(`--shard`, CI 작업자 3)으로 동시에 돕니다
- E2E가 띄우는 로컬 서버 포트(검색 4173·어드민 4174·앱 4175·대체 빌드 4183·보안 헤더 4190·Storybook 4192)는 `e2e/ports.ts` 한곳에 있고, 다른 작업과 겹치면 `E2E_PORT_BASE`로 통째로 옮깁니다(예: `E2E_PORT_BASE=4120 pnpm e2e` → 4120·4121·4122·4130·4137·4139). Lighthouse(`lighthouserc.json`)는 4173·4174 그대로입니다
