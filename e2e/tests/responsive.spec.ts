import { expect, test } from "@playwright/test";

import { expectNoA11yViolations, expectNoHorizontalOverflow, freshStart } from "./helpers.ts";

// 주소마다 새 브라우저 문맥에서 연다(데모 백엔드가 뜬 뒤 화면 전체를 잰다).
for (const url of [
  "http://localhost:4173/",
  "http://localhost:4173/search?q=%ED%95%9C",
  "http://localhost:4173/books/9788936433598",
  "http://localhost:4174/login",
]) {
  test(`좁은 화면에서 옆으로 넘치지 않고 axe 위반이 없다: ${url}`, async ({ page }) => {
    await freshStart(page, url);
    await expect(page.locator("main")).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoA11yViolations(page);
  });
}
