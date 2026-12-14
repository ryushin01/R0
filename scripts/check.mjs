// CI와 같은 검사를 로컬에서 한 번에 돌린다. CI(.github/workflows/ci.yml)도 작업마다 이 스크립트의 단계를 부른다.
// 사용: pnpm check            모든 단계(Flutter는 flutter가 있을 때, 시각 회귀는 Linux이거나 Docker가 있을 때)
//       pnpm check static     audit·lint·format·typecheck·단위 테스트(커버리지 기준선)
//       pnpm check light      형식·버전 동기화 테스트만(웹 코드가 바뀌지 않은 PR의 CI)
//       pnpm check build      스토리(axe)·빌드·번들 크기
//       pnpm check e2e        Playwright(web·web-mobile·offline·visual)
//       pnpm check lighthouse Lighthouse(먼저 build)
//       pnpm check flutter    앱 형식·분석·테스트(커버리지 기준선)
// CHECK_AFFECTED=1이면 turbo 작업을 바뀐 패키지와 그에 기대는 패키지만 돌린다(PR의 CI).
import { spawnSync } from "node:child_process";
import process from "node:process";

const affected = process.env.CHECK_AFFECTED === "1" ? ["--affected"] : [];
const env = { ...process.env, VITE_DEMO_MODE: "1" };

function has(command) {
  return spawnSync(command, ["--version"], { stdio: "ignore", shell: true }).status === 0;
}

function run(title, command, args, options = {}) {
  const started = Date.now();
  console.info(`\n▶ ${title}: ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, { stdio: "inherit", env, shell: false, ...options });
  const seconds = ((Date.now() - started) / 1000).toFixed(0);
  if (result.status !== 0) {
    console.error(`✖ ${title} 실패(${seconds}초)`);
    process.exit(result.status ?? 1);
  }
  console.info(`✔ ${title}(${seconds}초)`);
}

// 버전 동기화 테스트는 앱(pubspec)·README만 바뀌어도 어긋날 수 있어 --affected와 관계없이 늘 돌린다.
function versionSync() {
  run("버전 동기화", "pnpm", [
    "--filter",
    "@r0/domain",
    "exec",
    "vitest",
    "run",
    "src/version-sync.test.ts",
  ]);
}

const stages = {
  static() {
    run("보안 감사", "pnpm", ["audit", "--prod", "--audit-level", "high"]);
    run("린트", "pnpm", ["turbo", "run", "lint", ...affected]);
    run("형식", "pnpm", ["format:check"]);
    run("타입", "pnpm", ["turbo", "run", "typecheck", ...affected]);
    run("단위 테스트·커버리지", "pnpm", ["turbo", "run", "test:coverage", ...affected]);
    run("커버리지 표", "node", ["scripts/coverage-report.mjs"]);
    // --affected면 domain이 바뀌지 않았을 때 위 단위 테스트에서 빠지므로 따로 돌린다.
    if (affected.length > 0) versionSync();
  },
  light() {
    run("형식", "pnpm", ["format:check"]);
    versionSync();
  },
  build() {
    run("스토리(axe)", "pnpm", ["turbo", "run", "test:stories", ...affected]);
    // 빌드는 E2E·Lighthouse가 다시 쓰므로 늘 모두 만든다(바뀌지 않은 패키지는 turbo 캐시에서 꺼냄).
    run("빌드", "pnpm", ["turbo", "run", "build"]);
    run("번들 크기", "pnpm", ["turbo", "run", "size"]);
  },
  e2e() {
    const projects = ["web", "web-mobile", "offline", "visual", "visual-mobile"];
    const shard = process.env.E2E_SHARD ? [`--shard=${process.env.E2E_SHARD}`] : [];
    run("E2E", "pnpm", [
      "--filter",
      "@r0/e2e",
      "exec",
      "playwright",
      "test",
      ...projects.flatMap((p) => ["--project", p]),
      ...shard,
    ]);
    // macOS·Windows에서는 visual이 건너뛰므로 Docker(Linux)에서 따로 비교한다.
    if (process.platform !== "linux" && !process.env.CI) {
      if (has("docker") && spawnSync("docker", ["info"], { stdio: "ignore" }).status === 0)
        run("시각 회귀(Docker)", "bash", ["scripts/visual-docker.sh"]);
      else console.warn("⚠ Docker가 없어 시각 회귀를 건너뜁니다(CI에서 비교합니다).");
    }
  },
  lighthouse() {
    run("Lighthouse(검색 웹)", "pnpm", ["--filter", "@r0/search", "lhci"]);
    run("Lighthouse(어드민)", "pnpm", ["--filter", "@r0/admin", "lhci"]);
  },
  flutter() {
    const cwd = "apps/mobile";
    run("앱 의존성", "flutter", ["pub", "get"], { cwd });
    run(
      "앱 형식",
      "dart",
      ["format", "-l", "120", "--output=none", "--set-exit-if-changed", "lib", "test"],
      { cwd },
    );
    run("앱 분석", "flutter", ["analyze"], { cwd });
    run("앱 테스트·커버리지", "flutter", ["test", "--coverage"], { cwd });
    run("커버리지 표", "node", ["scripts/coverage-report.mjs"]);
  },
};

const requested = process.argv.slice(2);
const order =
  requested.length > 0 ? requested : ["static", "build", "flutter", "e2e", "lighthouse"];
for (const name of order) {
  const stage = stages[name];
  if (!stage) {
    console.error(`알 수 없는 단계: ${name} (static·light·build·e2e·lighthouse·flutter)`);
    process.exit(2);
  }
  if (name === "flutter" && requested.length === 0 && !has("flutter")) {
    console.warn("⚠ flutter가 없어 앱 검사를 건너뜁니다.");
    continue;
  }
  console.info(`\n━━ ${name} ━━`);
  stage();
}
console.info("\n모든 검사를 통과했습니다.");
