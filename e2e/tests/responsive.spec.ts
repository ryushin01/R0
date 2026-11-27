import { expect, test } from "@playwright/test";

import { expectNoA11yViolations, expectNoHorizontalOverflow, waitForBoot } from "./helpers.ts";

test("좁은 화면에서 검색 웹·어드민이 옆으로 넘치지 않고 axe 위반이 없다", async ({ page }) => {
  for (const url of [
    "http://localhost:4173/",
    "http://localhost:4173/search?q=%ED%95%9C",
    "http://localhost:4173/books/9788936433598",
    "http://localhost:4174/login",
  ]) {
    await page.goto(url);
    await waitForBoot(page);
    await expect(page.locator("main")).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoA11yViolations(page);
  }
});
