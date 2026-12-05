# 배포

## 환경

| 화면 축        | 위치                                                     | 주소                                              | 배포 방식                                                                 |
| -------------- | -------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------- |
| 검색 웹        | Vercel `r0-search`(`apps/search/vercel.json`)            | https://r0-search-ryushin01.vercel.app/           | GitHub 연결, `main`만 배포(`git.deploymentEnabled`), PR은 미리보기 확인만 |
| 어드민 웹      | Vercel `r0-admin`(`apps/admin/vercel.json`)              | https://r0-admin-ryushin01.vercel.app/            | 같음                                                                      |
| 앱(Flutter 웹) | GitHub Pages(`.github/workflows/pages.yml`)              | https://ryushin01.github.io/R0/                   | `main`에서 `apps/mobile`이 바뀌면 데모 모드로 빌드해 배포                 |
| Storybook      | 검색 웹 빌드에 포함                                      | https://r0-search-ryushin01.vercel.app/storybook/ | 검색 웹과 함께                                                            |
| API 서버       | 공개 배포 없음(`apps/api`는 `node src/server.ts`로 실행) | —                                                 | 공개 데모는 브라우저 안 데모 백엔드를 씁니다                              |

Vercel은 Hobby 요금제로 계정 전체 하루 100회 배포 한도가 있습니다. 배포가 많은 날은 버전 단위로 묶고, 한도에 걸리면 병합·릴리스까지만 하고 다음 날 반영합니다.

## 환경 변수

데모 배포에는 `VITE_DEMO_MODE=1`만 둡니다. 전체 이름과 설명은 각 `.env.example`에 있습니다(값은 커밋하지 않음).

- 검색 웹(`apps/search/.env.example`): `VITE_API_URL`, `VITE_DEMO_MODE`, `VITE_SENTRY_DSN`, `VITE_ADMIN_URL`, `VITE_APP_URL`
- 어드민 웹(`apps/admin/.env.example`): `VITE_API_URL`, `VITE_DEMO_MODE`, `VITE_SENTRY_DSN`, `VITE_SEARCH_URL`, `VITE_APP_URL`
- API 서버(`apps/api/.env.example`): `PORT`, `HOST`, `R0_DEMO`(운영에서는 비움), `DATABASE_URL`, `PGLITE_DATA_DIR`, `JWT_SECRET`, `CORS_ORIGINS`, `YES24_API_KEY`, `S3_*`, `SMTP_URL`, `MAIL_FROM`
- 앱 푸시: 앱 빌드의 `--dart-define R0_FIREBASE_*`

`VITE_*`에는 비밀값을 넣지 않습니다.

## 배포 전 체크리스트

- [ ] `pnpm check`(static·build·e2e·lighthouse, 앱이 바뀌면 flutter)를 통과했습니다. CI(`ci.yml`)가 같은 단계를 돌립니다
- [ ] `CHANGELOG.md`의 `[Unreleased]`를 새 버전 절로 옮기고 README 버전 배지·워크스페이스 `package.json` 버전을 맞췄습니다
- [ ] 번들 예산(`pnpm size`)과 Lighthouse 기준을 낮추지 않았습니다
- [ ] 새 환경 변수가 있으면 `.env.example`과 이 문서에 적었습니다

## 릴리스 절차

1. 브랜치 → PR → CI 통과 → squash 병합
2. 병합 커밋 전체 SHA를 대상으로 태그·GitHub 릴리스 `vX.Y.Z`(본문은 `CHANGELOG.md`의 해당 절)
3. Vercel 배포가 병합 커밋에서 READY인지, 검색·어드민·앱·Storybook 주소가 200인지 확인
4. `bash ~/Documents/Archive/Backup/backup.sh`로 버전 백업

## 롤백

- Vercel: 대시보드 Deployments에서 직전 정상 배포의 **Instant Rollback**(또는 Promote to Production)
- 앱(GitHub Pages): 문제 커밋을 `git revert`한 PR을 병합하면 `pages.yml`이 다시 배포합니다
- 코드 되돌리기: `git revert <병합 커밋>`을 새 브랜치에서 PR로 병합(`main`에 직접 푸시하지 않음)
