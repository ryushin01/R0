// 스토리 테스트(axe 포함). 캐시가 없는 첫 실행에서는 Storybook이 의존성을 도중에 다시 묶어
// 일부 파일이 "Failed to fetch dynamically imported module"로 실패한다. 그때만 한 번 더 돌린다.
import { spawnSync } from "node:child_process";
import process from "node:process";

function run() {
  const result = spawnSync("pnpm", ["exec", "vitest", "run", "--project", "storybook"], {
    encoding: "utf8",
  });
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  return result;
}

let result = run();
if (
  result.status !== 0 &&
  /Failed to fetch dynamically imported module/.test(result.stdout + result.stderr)
) {
  console.info("\n의존성을 다시 묶은 뒤 스토리 테스트를 한 번 더 돌립니다.\n");
  result = run();
}
process.exit(result.status ?? 1);
