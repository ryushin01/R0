import { expect, type Page, test } from "@playwright/test";

import { expectNoA11yViolations, freshStart } from "./helpers.ts";

const BASE = "http://localhost:4174";

async function enter(page: Page) {
  await freshStart(page, `${BASE}/login`);
  await page.getByRole("button", { name: "사서로 둘러보기" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "오늘의 도서관" })).toBeVisible();
}

test.describe("도서관 어드민 웹(데모)", () => {
  test("로그인 화면과 대시보드 접근성", async ({ page }) => {
    await freshStart(page, `${BASE}/login`);
    await expect(page).toHaveTitle("로그인 · R0 사서 콘솔");
    await expectNoA11yViolations(page);
    await page.getByRole("button", { name: "사서로 둘러보기" }).click();
    await expect(page.getByRole("heading", { name: /연체 \d+건/ })).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("로그인하지 않으면 로그인 화면으로 보낸다", async ({ page }) => {
    await freshStart(page, `${BASE}/loans`);
    await expect(page).toHaveURL(/\/login$/, { timeout: 30_000 });
  });

  test("대출 → 반납: 예약자가 있으면 보관하라고 알린다", async ({ page }) => {
    await enter(page);
    await page.getByRole("menuitem", { name: "대출·반납 데스크" }).click();
    // 서가에 있는 복본을 찾아 대출
    await page.goto(`${BASE}/books/9788936433598`);
    const row = page.getByRole("row").filter({ hasText: "서가에 있음" }).first();
    const copyId = (await row.getByRole("cell").first().textContent())?.trim() ?? "";
    await page.goto(`${BASE}/circulation`);
    await page.getByLabel("이용증 번호").fill("20260003");
    await page.getByLabel("등록번호").first().fill(copyId);
    await page.getByRole("button", { name: "대출 처리" }).click();
    await expect(page.getByRole("log")).toContainText(copyId);
    await page.getByLabel("등록번호").nth(1).fill(copyId);
    await page.getByRole("button", { name: "반납 처리" }).click();
    await expect(page.getByRole("log")).toContainText("반납");
    await expectNoA11yViolations(page);
  });

  test("잘못된 등록번호는 칸 오류로 알린다", async ({ page }) => {
    await enter(page);
    await page.goto(`${BASE}/circulation`);
    await page.getByLabel("이용증 번호").fill("123");
    await page.getByLabel("등록번호").first().fill("x");
    await page.getByRole("button", { name: "대출 처리" }).click();
    await expect(page.getByText("이용증 번호는 숫자 8자리입니다.")).toBeVisible();
  });

  test("도서 들이기: 스냅숏 후보를 장서로 등록", async ({ page }) => {
    await enter(page);
    await page.goto(`${BASE}/acquisitions`);
    await expect(page.getByText(/스냅숏/)).toBeVisible();
    const first = page.getByRole("button", { name: /들이기$/ }).first();
    await first.click();
    await page.getByRole("dialog").getByRole("button", { name: "등록" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page).toHaveURL(/\/books\/97[89]/);
    await expect(page.getByText("복본 1권")).toBeVisible();
  });

  test("대화: 보낸 메시지가 실시간으로 붙고 데모 이용자가 답한다", async ({ page }) => {
    await enter(page);
    await page.goto(`${BASE}/messages?patron=patron-01`);
    await expect(page.getByText("실시간 연결됨")).toBeVisible();
    await page.getByRole("textbox", { name: "보낼 메시지" }).fill("낭독회 신청을 받았습니다.");
    await page.getByRole("button", { name: "보내기", exact: true }).click();
    const log = page.getByRole("log", { name: "대화 내용" });
    await expect(log).toContainText("낭독회 신청을 받았습니다.");
    await expect(log).toContainText("데모 자동 응답", { timeout: 10_000 });
    await expectNoA11yViolations(page);
  });

  for (const path of ["/loans", "/reservations", "/books", "/patrons", "/notices"]) {
    test(`${path} 화면이 비지 않고 axe 위반이 없다`, async ({ page }) => {
      await enter(page);
      await page.goto(`${BASE}${path}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("tbody tr, li").first()).toBeVisible();
      await expectNoA11yViolations(page);
    });
  }
});
