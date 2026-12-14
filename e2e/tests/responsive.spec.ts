import { expect, test } from "@playwright/test";

import { ADMIN_URL, SEARCH_URL } from "../ports.ts";
import {
  expectNoA11yViolations,
  expectNoHorizontalOverflow,
  freshStart,
  waitForBoot,
} from "./helpers.ts";

// 주소마다 새 브라우저 문맥에서 연다(데모 백엔드가 뜬 뒤 화면 전체를 잰다).
for (const url of [
  `${SEARCH_URL}/`,
  `${SEARCH_URL}/search?q=%ED%95%9C`,
  `${SEARCH_URL}/books/9788936433598`,
  `${ADMIN_URL}/login`,
]) {
  test(`좁은 화면에서 옆으로 넘치지 않고 axe 위반이 없다: ${url}`, async ({ page }) => {
    await freshStart(page, url);
    await expect(page.locator("main")).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectNoA11yViolations(page);
  });
}

// 어드민 로그인 뒤 화면: 좁은 화면에서 머리글(HUD 머리글·제목)이 화면 안에 다 보이고 다른 요소에 가리지 않는다.
const ADMIN = ADMIN_URL;
for (const path of [
  "/",
  "/circulation",
  "/loans",
  "/reservations",
  "/books",
  "/books/9788936433598",
  "/acquisitions",
  "/patrons",
  "/messages",
  "/notices",
]) {
  test(`어드민 ${path}: 좁은 화면에서 머리글이 잘리거나 가리지 않고 옆으로 넘치지 않는다`, async ({
    page,
  }) => {
    await freshStart(page, `${ADMIN}/login`);
    await page.getByRole("button", { name: "사서로 둘러보기" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "오늘의 도서관" })).toBeVisible();
    if (path !== "/") {
      await page.goto(`${ADMIN}${path}`);
      await waitForBoot(page);
    }
    const heading = page.getByRole("main").getByRole("heading", { level: 1 }).first();
    await expect(heading).toBeVisible();
    // 머리글 묶음(HUD 머리글 + 제목)의 글자가 놓인 줄마다 왼쪽 끝을 확인한다.
    const header = page.getByRole("main").locator("header").first();
    const clipped = await header.evaluate((root) => {
      const width = document.documentElement.clientWidth;
      const problems: string[] = [];
      for (const el of Array.from(root.querySelectorAll("p, h1"))) {
        const box = el.getBoundingClientRect();
        if (box.width === 0) continue;
        if (box.left < 0 || box.right > width + 1)
          problems.push(`${el.tagName} 화면 밖(${box.left}~${box.right})`);
        // 왼쪽 끝 바로 안쪽에서 맨 위에 있는 요소가 머리글 자신이어야 한다(겹친 요소에 가리지 않음).
        const top = document.elementFromPoint(box.left + 2, box.top + box.height / 2);
        if (!top || !(el === top || el.contains(top)))
          problems.push(`${el.tagName} 왼쪽이 다른 요소에 가림(${top?.className ?? "없음"})`);
      }
      return problems;
    });
    expect(clipped).toEqual([]);
    await expectNoHorizontalOverflow(page);
  });
}

test("어드민: 좁은 화면에서 메뉴 단추로 서랍을 열고 닫으며, 접힌 메뉴에는 Tab이 닿지 않는다", async ({
  page,
}) => {
  await freshStart(page, `${ADMIN}/login`);
  await page.getByRole("button", { name: "사서로 둘러보기" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "오늘의 도서관" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "사서 메뉴" });
  const toggle = page.getByRole("button", { name: "메뉴", exact: true });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();

  // 접힌 메뉴의 링크는 Tab 순서에 없다: 본문 바로가기 → 데이터 초기화 → 메뉴 단추
  await page.locator("body").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(toggle).toBeFocused();

  // 열기: 본문을 누르지 않고 겹쳐 뜨며(가로 넘침 없음) 닫기 단추로 초점이 간다. Escape로 닫으면 메뉴 단추로 돌아온다.
  await page.keyboard.press("Enter");
  await expect(nav).toBeVisible();
  await expect(page.getByRole("button", { name: "메뉴 닫기" })).toBeFocused();
  await expectNoHorizontalOverflow(page);
  await expectNoA11yViolations(page);
  // 가려진 안내 띠·본문으로는 초점이 나가지 않는다.
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "데이터 초기화" })).not.toBeFocused();
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await expect(toggle).toBeFocused();

  // 메뉴에서 화면을 고르면 서랍이 닫힌다.
  await toggle.click();
  await nav.getByRole("menuitem", { name: "장서" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "장서" })).toBeVisible();
  await expect(nav).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});
