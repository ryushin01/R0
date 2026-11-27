import { defineConfig, devices } from "@playwright/test";

// 데모 빌드(검색 4173·어드민 4174), 서버에 닿지 않는 대체 빌드(검색 4183), Flutter 웹(4175, 있으면)을 띄운다.
const root = new URL("..", import.meta.url).pathname;
const flutterWeb = `${root}apps/mobile/build/web`;

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  // 테스트마다 브라우저 안에서 PGlite를 새로 띄우므로 동시 실행 수를 줄인다.
  workers: process.env.CI ? 2 : 4,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { locale: "ko-KR", timezoneId: "Asia/Seoul", trace: "retain-on-failure" },
  projects: [
    {
      name: "web",
      testIgnore: /(offline|mobile|responsive)\.spec\.ts$/,
      use: { ...devices["Desktop Chrome"] },
    },
    { name: "web-mobile", testMatch: /responsive\.spec\.ts$/, use: { ...devices["Pixel 7"] } },
    { name: "offline", testMatch: /offline\.spec\.ts$/, use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", testMatch: /mobile\.spec\.ts$/, use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command:
        "pnpm --filter @r0/search exec vite build --outDir dist-e2e && pnpm --filter @r0/search exec vite preview --outDir dist-e2e --port 4173 --strictPort",
      url: "http://localhost:4173",
      env: { VITE_DEMO_MODE: "1" },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      cwd: root,
    },
    {
      command:
        "pnpm --filter @r0/admin exec vite build --outDir dist-e2e && pnpm --filter @r0/admin exec vite preview --outDir dist-e2e --port 4174 --strictPort",
      url: "http://localhost:4174",
      env: { VITE_DEMO_MODE: "1" },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      cwd: root,
    },
    {
      // 서버 주소가 있지만 닿지 않는 빌드: 짧은 시간 뒤 브라우저 안 데이터로 대신해야 한다.
      command:
        "pnpm --filter @r0/search exec vite build --outDir dist-fallback && pnpm --filter @r0/search exec vite preview --outDir dist-fallback --port 4183 --strictPort",
      url: "http://localhost:4183",
      env: { VITE_DEMO_MODE: "", VITE_API_URL: "http://127.0.0.1:9" },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      cwd: root,
    },
    {
      // 검색 웹 데모 빌드를 vercel.json의 보안 헤더(CSP)와 함께 띄운다.
      command: `node ${root}e2e/serve-static.mjs ${root}apps/search/dist-e2e 4190 ${root}apps/search/vercel.json`,
      url: "http://localhost:4190/health",
      reuseExistingServer: !process.env.CI,
      timeout: 200_000,
    },
    {
      // Flutter 웹 빌드(apps/mobile/build/web)를 정적으로 띄운다. 없으면 mobile 테스트가 건너뛴다.
      command: `node ${root}e2e/serve-static.mjs ${flutterWeb} 4175`,
      url: "http://localhost:4175/health",
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
});
