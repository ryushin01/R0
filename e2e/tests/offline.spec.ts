import { expect, test } from "@playwright/test";

import { expectNoA11yViolations, freshStart } from "./helpers.ts";

// 바깥 네트워크를 모두 막는다(localhost만 허용). 글꼴·데이터가 모두 저장소 안에서 와야 한다(표지 그림만 YES24에서 받고, 막히면 기본 썸네일).
test.beforeEach(async ({ context }) => {
  await context.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => route.abort());
});

test("서버에 닿지 않으면 브라우저 안 데이터로 대신하고 안내한다", async ({ page }) => {
  await freshStart(page, "http://localhost:4183/search?q=%ED%95%9C%EA%B0%95");
  await expect(
    page.getByRole("status").filter({ hasText: "오프라인 데이터로 표시 중" }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("heading", { name: /검색 결과 \d+권/ })).toBeVisible();
  await expectNoA11yViolations(page);
});

for (const url of [
  "http://localhost:4173/",
  "http://localhost:4173/books/9788936433598",
  "http://localhost:4174/login",
]) {
  test(`네트워크 없이도 화면이 뜬다: ${url}`, async ({ page }) => {
    const external: string[] = [];
    page.on("request", (r) => {
      // 표지 그림(YES24 이미지)만 바깥에서 받는다. 막히면 기본 썸네일로 대신한다.
      if (/^https:\/\/image\.yes24\.com\//.test(r.url())) return;
      if (!/^(https?:\/\/(localhost|127\.0\.0\.1)|data:|blob:)/.test(r.url()))
        external.push(r.url());
    });
    await freshStart(page, url);
    await expect(page.locator("main h1").first()).toBeVisible();
    await expect(page.getByText("서가를 불러오는 중")).toHaveCount(0, { timeout: 20_000 });
    const fontsOk = await page.evaluate(() => document.fonts.check('16px "Exo 2"'));
    expect(fontsOk).toBe(true);
    expect(external).toEqual([]);
  });
}
