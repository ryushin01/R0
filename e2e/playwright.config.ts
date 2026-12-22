import { defineConfig, devices } from "@playwright/test";

import {
  ADMIN_URL,
  APP_URL,
  FALLBACK_URL,
  HEADERS_URL,
  PORTS,
  SEARCH_URL,
  STORYBOOK_URL,
} from "./ports.ts";

// 데모 빌드(검색 4173·어드민 4174), 서버에 닿지 않는 대체 빌드(검색 4183), Flutter 웹(4175, 있으면),
// Storybook 정적 빌드(4192, 있으면)를 띄운다. 포트는 E2E_PORT_BASE로 옮길 수 있다(ports.ts).
// E2E_PREBUILT=1이면 데모 빌드를 새로 만들지 않고 `pnpm build`(VITE_DEMO_MODE=1)의 dist를 그대로 쓴다(CI의 build 작업 결과).
const root = new URL("..", import.meta.url).pathname;
const flutterWeb = `${root}apps/mobile/build/web`;
const prebuilt = Boolean(process.env.E2E_PREBUILT);
const demoOut = prebuilt ? "dist" : "dist-e2e";
const storybook = prebuilt
  ? `${root}apps/search/dist/storybook`
  : `${root}packages/ui/storybook-static`;

// Vite 8.4부터 한 앱의 preview 서버를 하나만 띄우게 막으므로(command-lock), 검색 웹을 데모·대체 빌드 두 벌로 띄우려고 끈다.
const previewFlags = "--strictPort --bypass-lock";

/** 데모 빌드를 만들고(미리 만든 것이 없으면) 미리보기 서버로 띄우는 명령 */
function demoServer(app: "search" | "admin", port: number) {
  const preview = `pnpm --filter @r0/${app} exec vite preview --outDir ${demoOut} --port ${port} ${previewFlags}`;
  return prebuilt
    ? preview
    : `pnpm --filter @r0/${app} exec vite build --outDir ${demoOut} && ${preview}`;
}

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  // 테스트마다 브라우저 안에서 PGlite를 새로 띄우므로 동시 실행 수를 줄인다.
  workers: process.env.CI ? 3 : 4,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [["github"], ["list"], ["html", { open: "never", outputFolder: "playwright-report" }]]
    : "list",
  // 시각 회귀 기준 이미지: 프로젝트(데스크톱·모바일)별로 한 벌. Linux(CI·Docker)에서 만든다.
  snapshotPathTemplate: "{testDir}/__screenshots__/{projectName}/{arg}{ext}",
  use: { locale: "ko-KR", timezoneId: "Asia/Seoul", trace: "retain-on-failure" },
  projects: [
    {
      name: "web",
      testIgnore: /(offline|mobile|responsive|visual)\.spec\.ts$/,
      use: { ...devices["Desktop Chrome"] },
    },
    { name: "web-mobile", testMatch: /responsive\.spec\.ts$/, use: { ...devices["Pixel 7"] } },
    { name: "offline", testMatch: /offline\.spec\.ts$/, use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", testMatch: /mobile\.spec\.ts$/, use: { ...devices["Pixel 7"] } },
    { name: "visual", testMatch: /visual\.spec\.ts$/, use: { ...devices["Desktop Chrome"] } },
    { name: "visual-mobile", testMatch: /visual\.spec\.ts$/, use: { ...devices["Pixel 7"] } },
    // README 스크린샷 촬영(pnpm screenshots). docs/screenshots를 덮어쓰므로 `pnpm e2e`에는 끼지 않게 따로 켠다.
    ...(process.env.README_SCREENSHOTS
      ? [
          {
            name: "screenshots",
            testMatch: /readme\.screenshots\.ts$/,
            use: { ...devices["Desktop Chrome"] },
          },
        ]
      : []),
  ],
  webServer: [
    {
      command: demoServer("search", PORTS.search),
      url: SEARCH_URL,
      env: { VITE_DEMO_MODE: "1" },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      cwd: root,
    },
    {
      command: demoServer("admin", PORTS.admin),
      url: ADMIN_URL,
      env: { VITE_DEMO_MODE: "1" },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      cwd: root,
    },
    {
      // 서버 주소가 있지만 닿지 않는 빌드: 짧은 시간 뒤 브라우저 안 데이터로 대신해야 한다.
      command: `pnpm --filter @r0/search exec vite build --outDir dist-fallback && pnpm --filter @r0/search exec vite preview --outDir dist-fallback --port ${String(PORTS.fallback)} ${previewFlags}`,
      url: FALLBACK_URL,
      env: { VITE_DEMO_MODE: "", VITE_API_URL: "http://127.0.0.1:9" },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      cwd: root,
    },
    {
      // 검색 웹 데모 빌드를 public/_headers의 보안 헤더(CSP)와 함께 띄운다.
      command: `node ${root}e2e/serve-static.mjs ${root}apps/search/${demoOut} ${String(PORTS.headers)} ${root}apps/search/public/_headers`,
      url: `${HEADERS_URL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 200_000,
    },
    {
      // Flutter 웹 빌드(apps/mobile/build/web)를 정적으로 띄운다. 없으면 mobile 테스트가 건너뛴다.
      command: `node ${root}e2e/serve-static.mjs ${flutterWeb} ${String(PORTS.app)}`,
      url: `${APP_URL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      // Storybook 정적 빌드(시각 회귀·보안 헤더). 없으면 스토리 검사를 건너뛴다.
      // 운영에서는 검색 웹의 /storybook/ 아래에 놓이므로 검색 웹 _headers를 그 경로 기준으로 붙인다.
      command: `node ${root}e2e/serve-static.mjs ${storybook} ${String(PORTS.storybook)} ${root}apps/search/public/_headers /storybook`,
      url: `${STORYBOOK_URL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
});
