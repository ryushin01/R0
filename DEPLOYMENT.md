# 배포

## 환경

| 화면 축        | 위치                                                                                | 주소                                             | 배포 방식                                                 |
| -------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------- |
| 검색 웹        | Cloudflare Pages `r0-search-ryushin01`(`deploy.yml`, `apps/search/public/_headers`) | https://r0-search-ryushin01.pages.dev/           | `main` 푸시 때 배포, PR 미리보기 없음                     |
| 어드민 웹      | Cloudflare Pages `r0-admin-ryushin01`(`deploy.yml`, `apps/admin/public/_headers`)   | https://r0-admin-ryushin01.pages.dev/            | 같음                                                      |
| 앱(Flutter 웹) | GitHub Pages(`.github/workflows/pages.yml`)                                         | https://ryushin01.github.io/R0/                  | `main`에서 `apps/mobile`이 바뀌면 데모 모드로 빌드해 배포 |
| Storybook      | 검색 웹 빌드에 포함                                                                 | https://r0-search-ryushin01.pages.dev/storybook/ | 검색 웹과 함께                                            |
| API 서버       | 공개 배포 없음(`apps/api`는 `node src/server.ts`로 실행)                            | —                                                | 공개 데모는 브라우저 안 데모 백엔드를 씁니다              |

2026-12-06 Vercel(Hobby) 팀이 무료 사용량 초과로 멈춰 검색·어드민 웹을 Cloudflare Pages로 옮겼습니다. `main`에 푸시하면 `.github/workflows/deploy.yml`이 `VITE_DEMO_MODE=1`로 두 앱을 빌드해 올립니다. `deploy.yml`·`pages.yml`은 손으로 실행(`workflow_dispatch`)해도 `main`에서만 배포합니다.

## 환경 변수

데모 배포에는 `VITE_DEMO_MODE=1`만 둡니다. 전체 이름과 설명은 각 `.env.example`에 있습니다(값은 커밋하지 않음).

- 검색 웹(`apps/search/.env.example`): `VITE_API_URL`, `VITE_DEMO_MODE`, `VITE_SENTRY_DSN`, `VITE_ADMIN_URL`, `VITE_APP_URL`
- 어드민 웹(`apps/admin/.env.example`): `VITE_API_URL`, `VITE_DEMO_MODE`, `VITE_SENTRY_DSN`, `VITE_SEARCH_URL`, `VITE_APP_URL`
- API 서버(`apps/api/.env.example`, 검증은 `apps/api/src/env.ts`): `PORT`, `HOST`, `R0_DEMO`(운영에서는 비움), `DATABASE_URL`, `PGLITE_DATA_DIR`, `DB_TIMEOUT_MS`(기본 3000), `JWT_SECRET`, `CORS_ORIGINS`, `YES24_API_KEY`, `YES24_TIMEOUT_MS`(기본 4000), `S3_*`, `SMTP_URL`, `MAIL_FROM`, `FCM_PROJECT_ID`·`FCM_CLIENT_EMAIL`·`FCM_PRIVATE_KEY`(푸시, 셋 모두 있을 때만), `UPLOAD_DIR`(기본 `.data/uploads`)
- 앱 푸시·오류 수집: 앱 빌드의 `--dart-define R0_FIREBASE_*`(`API_KEY`·`APP_ID`·`SENDER_ID`·`PROJECT_ID`). 앱 ID는 플랫폼마다 다르므로 안드로이드와 iOS를 따로 빌드합니다. 공개 데모 빌드(`pages.yml`)에는 넣지 않습니다

`VITE_*`에는 비밀값을 넣지 않습니다.

## 배포 전 체크리스트

- [ ] `pnpm check`(static·build·e2e·lighthouse, 앱이 바뀌면 flutter)를 통과했습니다. CI(`ci.yml`)가 같은 단계를 돌립니다
- [ ] `CHANGELOG.md`의 `[Unreleased]`를 새 버전 절로 옮기고 README 버전 배지·워크스페이스 `package.json` 버전을 맞췄습니다
- [ ] 번들 예산(`pnpm size`)과 Lighthouse 기준을 낮추지 않았습니다
- [ ] 새 환경 변수가 있으면 `.env.example`과 이 문서에 적었습니다

## 릴리스 절차

1. 브랜치 → PR → CI 통과 → squash 병합
2. 병합 커밋 전체 SHA를 대상으로 태그·GitHub 릴리스 `vX.Y.Z`(본문은 `CHANGELOG.md`의 해당 절)
3. `Deploy` 워크플로가 병합 커밋에서 성공했는지, 검색·어드민·앱·Storybook 주소가 200인지 확인
4. `bash ~/Documents/Archive/Backup/backup.sh`로 버전 백업

## 서버·DB 변경

**`apps/api/`나 `packages/core/src/migrations.ts`를 바꾸는 PR은 배포 전 대표 승인 대상입니다.** PR 본문에 무엇이 바뀌는지, 지워지거나 막히는 데이터가 있는지, 되돌리는 방법을 적습니다.

API 서버와 운영 DB는 아직 없습니다. 서버를 처음 띄우는 일(호스팅·DB·Firebase 서비스 계정 키)도 대표가 먼저 정합니다.

### 마이그레이션은 언제 적용되나

따로 돌리는 명령이 없습니다. **서버가 켜질 때(`apps/api/src/db.ts`의 `openDb`) `migrate()`가 `DATABASE_URL`의 DB에 아직 적용하지 않은 번호를 차례로 적용하고** `schema_migrations` 표에 남깁니다. 그래서 새 서버 코드를 운영에 띄우는 것이 곧 스키마 변경이고, 승인은 서버를 띄우기 전에 받아야 합니다.

공개 데모는 `main`에 병합하면 배포되고, 방문자 브라우저의 PGlite(IndexedDB)에 같은 마이그레이션이 적용됩니다(`packages/demo/src/index.ts`).

### 마이그레이션 만들기

생성 명령은 없고 손으로 씁니다.

1. `packages/core/src/migrations.ts`의 `MIGRATIONS` 끝에 다음 `id`로 하나를 더합니다. 이미 있는 항목은 고치지 않습니다(적용한 DB에서는 다시 돌지 않음).
2. SQL은 `;`과 줄바꿈으로 나눠 한 문장씩 돌리므로, 문장 안에 `;` 뒤 줄바꿈이 들어가는 함수 본문은 쓸 수 없습니다.
3. `pnpm --filter @r0/core test`와 `pnpm --filter @r0/api test`로 PGlite에서 처음부터 적용되는지 봅니다.

### 적용 전 확인

- [ ] 대표 승인을 받았습니다
- [ ] 운영 DB를 백업했습니다. 예: `pg_dump "$DATABASE_URL" -Fc -f r0-<날짜>.dump`(DB 호스팅을 정하지 않아 실제로 해 본 적은 없음)
- [ ] 지금 적용된 번호를 적었습니다: `select id, name, applied_at from schema_migrations order by id`
- [ ] 큰 표를 바꾸는 문장이 10초 안에 끝납니다(서버 연결의 `query_timeout`이 10초라 넘으면 실패)
- [ ] 직전 서버 코드가 바뀐 스키마에서도 돕니다(되돌릴 때 필요)

### 운영에 적용

1. 서버를 하나만 새 코드로 켭니다: `pnpm --filter @r0/api start`. 여러 대를 함께 켜면 같은 마이그레이션을 동시에 시도합니다.
2. `GET /api/status`에서 DB 종류가 PostgreSQL이고 `dbFallback`이 `false`인지 봅니다. DB에 닿지 않으면 서버가 PGlite로 대신 켜져 운영 DB는 바뀌지 않습니다.
3. `schema_migrations`에 새 번호가 생겼는지 확인하고 나머지 서버를 켭니다.

### 되돌리는 방법

되돌리기용(down) 마이그레이션은 없습니다. **앞으로 고칩니다.**

1. 적용 중 실패하면 그 번호 전체가 트랜잭션으로 되돌려지고 서버가 켜지지 않습니다. 직전 서버 코드로 다시 켭니다.
2. 적용한 뒤 문제면 먼저 직전 서버 코드로 돌아갑니다. 옛 코드는 모르는 번호를 무시하지만 스키마는 바뀐 채 남습니다.
3. 스키마를 바로잡을 때는 다음 `id`의 새 마이그레이션을 더해 같은 절차(승인 → 적용)로 올립니다. `schema_migrations`의 줄을 손으로 지우지 않습니다.
4. 데이터가 지워졌으면 서버를 멈추고 백업을 새 DB에 되돌린 뒤 `DATABASE_URL`을 바꿉니다: `pg_restore --no-owner -d "<새 DB 주소>" r0-<날짜>.dump`.

## 롤백

- Cloudflare Pages: 대시보드(Workers & Pages → 프로젝트 → Deployments)에서 직전 정상 배포의 **Rollback**
- 앱(GitHub Pages): 문제 커밋을 `git revert`한 PR을 병합하면 `pages.yml`이 다시 배포합니다
- 서버·DB: 위 [되돌리는 방법](#되돌리는-방법)
- 코드 되돌리기: `git revert <병합 커밋>`을 새 브랜치에서 PR로 병합(`main`에 직접 푸시하지 않음)
