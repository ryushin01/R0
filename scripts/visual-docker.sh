#!/usr/bin/env bash
# 시각 회귀를 CI와 같은 Linux(Playwright 공식 Docker 이미지)에서 돌린다. macOS·Windows는 글꼴 렌더링이 달라
# 기준 이미지를 직접 만들 수 없다. 사용: bash scripts/visual-docker.sh [--update-snapshots]
# - 저장소를 컨테이너 안으로 복사해(node_modules 제외) 설치·빌드하므로 내 컴퓨터의 node_modules는 건드리지 않는다.
# - 기준 이미지(e2e/tests/__screenshots__)와 결과(e2e/test-results, e2e/playwright-report)만 다시 꺼내 온다.
# - pnpm 저장소는 Docker 볼륨(r0-pnpm-store)에 남겨 다음 실행을 빠르게 한다.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
version="$(node -p "require('$root/e2e/node_modules/@playwright/test/package.json').version")"
image="mcr.microsoft.com/playwright:v${version}-noble"
pnpm_version="$(node -p "require('$root/package.json').packageManager.split('@')[1]")"

docker run --rm --ipc=host --init \
  -v "$root:/src:ro" \
  -v "$root/e2e:/out" \
  -v r0-pnpm-store:/pnpm-store \
  -e CI=1 -e VITE_DEMO_MODE=1 -e E2E_PREBUILT=1 \
  "$image" bash -euo pipefail -c "
    npm i -g pnpm@${pnpm_version} >/dev/null
    # Docker가 저장소 경로를 공유하지 않으면(예: colima는 기본으로 홈 아래만) /src가 비어 보인다.
    # 그대로 두면 설치·테스트가 아무것도 하지 않고 성공으로 끝나므로 여기서 멈춘다.
    if [ ! -f /src/package.json ]; then
      echo '저장소가 컨테이너 안에서 보이지 않습니다(${root}). Docker가 공유하는 경로(예: 홈 아래)로 옮겨 다시 실행하세요.' >&2
      exit 2
    fi
    mkdir /work && cd /src
    tar --exclude=node_modules --exclude=.git --exclude=dist --exclude=dist-e2e --exclude=dist-fallback \
      --exclude=storybook-static --exclude=.turbo --exclude=apps/mobile -cf - . | tar -xf - -C /work
    cd /work
    pnpm config set store-dir /pnpm-store >/dev/null
    pnpm install --frozen-lockfile >/dev/null
    pnpm --filter @r0/search --filter @r0/admin build >/dev/null
    status=0
    pnpm --filter @r0/e2e exec playwright test --project visual --project visual-mobile $* || status=\$?
    rm -rf /out/tests/__screenshots__ /out/test-results /out/playwright-report
    cp -r e2e/tests/__screenshots__ /out/tests/ 2>/dev/null || true
    cp -r e2e/test-results e2e/playwright-report /out/ 2>/dev/null || true
    exit \$status
  "
