// 커버리지 표: 패키지마다 vitest가 쓴 coverage/coverage-summary.json과 앱의 coverage/lcov.info를 모아
// Markdown 표로 출력하고, CI에서는 $GITHUB_STEP_SUMMARY에도 쓴다. 전체(줄)와 앱(줄)이
// coverage-baseline.json 기준 아래면 실패한다. 패키지별 기준은 각 vitest 설정(thresholds)이 검사한다.
// 실행: pnpm coverage(측정 + 표) 또는 node scripts/coverage-report.mjs(이미 잰 결과로 표만)
import { appendFile, readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const root = path.resolve(import.meta.dirname, "..");
const PACKAGES = [
  ["packages/domain", "로직"],
  ["packages/core", "로직"],
  ["packages/web-kit", "로직"],
  ["apps/api", "로직"],
  ["packages/ui", "화면"],
  ["apps/search", "화면"],
  ["apps/admin", "화면"],
];
const METRICS = ["lines", "statements", "functions", "branches"];

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return null;
  }
}

const baseline = await readJson(path.join(root, "coverage-baseline.json"));
const rows = [];
const sum = { covered: 0, total: 0 };
for (const [dir, layer] of PACKAGES) {
  const summary = await readJson(path.join(root, dir, "coverage/coverage-summary.json"));
  if (!summary?.total) continue;
  const t = summary.total;
  sum.covered += t.lines.covered;
  sum.total += t.lines.total;
  rows.push([dir, layer, ...METRICS.map((m) => `${t[m].pct.toFixed(1)}%`)]);
}

let flutter = null;
try {
  const lcov = await readFile(path.join(root, "apps/mobile/coverage/lcov.info"), "utf8");
  let found = 0;
  let hit = 0;
  for (const line of lcov.split("\n")) {
    if (line.startsWith("LF:")) found += Number(line.slice(3));
    if (line.startsWith("LH:")) hit += Number(line.slice(3));
  }
  if (found > 0) flutter = { pct: (hit / found) * 100, hit, found };
} catch {
  // 앱 커버리지를 재지 않은 실행(웹만)
}

const failures = [];
const lines = [
  "### 커버리지",
  "",
  "| 패키지 | 계층 | 줄 | 문장 | 함수 | 분기 |",
  "| --- | --- | ---: | ---: | ---: | ---: |",
];
for (const r of rows) lines.push(`| \`${r[0]}\` | ${r.slice(1).join(" | ")} |`);
if (sum.total > 0) {
  const pct = (sum.covered / sum.total) * 100;
  lines.push(`| **웹·서버 전체** | | **${pct.toFixed(1)}%** (${sum.covered}/${sum.total}) | | | |`);
  // 일부 패키지만 돈 실행(affected)에서는 전체 기준을 보지 않는다.
  if (rows.length === PACKAGES.length && baseline && pct < baseline.total.lines)
    failures.push(
      `웹·서버 전체 줄 커버리지 ${pct.toFixed(1)}%가 기준 ${baseline.total.lines}%보다 낮습니다.`,
    );
}
if (flutter) {
  lines.push(
    `| \`apps/mobile\`(Flutter) | 앱 | ${flutter.pct.toFixed(1)}% (${flutter.hit}/${flutter.found}) | | | |`,
  );
  if (baseline && flutter.pct < baseline.flutter.lines)
    failures.push(
      `앱 줄 커버리지 ${flutter.pct.toFixed(1)}%가 기준 ${baseline.flutter.lines}%보다 낮습니다.`,
    );
}
if (rows.length === 0 && !flutter) lines.push("", "(잰 결과가 없습니다)");
lines.push(
  "",
  `기준: 로직 계층 줄·문장 80% 이상, 모든 패키지는 각 vitest 설정의 기준선, 전체 ${baseline?.total.lines ?? "-"}%·앱 ${baseline?.flutter.lines ?? "-"}% 이상.`,
);

const markdown = `${lines.join("\n")}\n`;
process.stdout.write(markdown);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, markdown);
if (failures.length) {
  for (const f of failures) console.error(`✖ ${f}`);
  process.exit(1);
}
