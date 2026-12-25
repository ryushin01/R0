import { expect, test } from "@playwright/test";

import { SEARCH_URL } from "../ports.ts";
import { expectNoA11yViolations, freshStart, waitForBoot } from "./helpers.ts";

const BASE = SEARCH_URL;

test.describe("도서관 내부 검색 웹(데모)", () => {
  test("첫 화면: 제목·검색칸·서가 장면과 데모 안내", async ({ page }) => {
    await freshStart(page, `${BASE}/`);
    await expect(page.getByRole("heading", { level: 1, name: /Read Zero/i })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "공개 데모" })).toBeVisible();
    await expect(page.getByText(/장서 \d+권 · 아래로/)).toBeVisible();
    await expect(page.getByRole("heading", { name: /800 문학/ })).toBeAttached();
    await expect(page).toHaveTitle("R0 도서관 검색");
    await expectNoA11yViolations(page);
  });

  test("본문 바로가기가 첫 Tab에서 보인다", async ({ page }) => {
    await freshStart(page, `${BASE}/search`);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "본문 바로가기" })).toBeFocused();
  });

  test("분야(장르) 필터: 추리소설만 보고, 음반에서 마크툽 Red Moon을 찾는다", async ({ page }) => {
    await freshStart(page, `${BASE}/search`);
    await page.getByRole("combobox", { name: "분야(장르)" }).selectOption("추리소설");
    await expect(page).toHaveURL(/category=/);
    await expect(page.getByRole("heading", { name: /검색 결과 \d+권/ })).toBeVisible();
    await expectNoA11yViolations(page);
    await page.goto(
      `${BASE}/search?${new URLSearchParams({ q: "히가시노", category: "추리소설" })}`,
    );
    await expect(page.getByRole("link", { name: "용의자 X의 헌신" })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "분야(장르)" })).toHaveValue("추리소설");
    await page.goto(`${BASE}/search?q=${encodeURIComponent("To You My Light")}&kind=music`);
    await expect(page.getByRole("link", { name: "Red Moon: To You My Light" })).toBeVisible();
  });

  test("필터 선택 상자의 화살표는 오른쪽 테두리에 붙지 않는다", async ({ page }) => {
    await freshStart(page, `${BASE}/search`);
    // 기본 화살표는 위치를 맞출 수 없어 직접 그립니다. 화살표 끝과 테두리 안쪽 사이는 왼쪽 안쪽 여백(14px)과 같습니다.
    const arrow = await page.getByRole("combobox", { name: "분야(장르)" }).evaluate((select) => {
      const style = getComputedStyle(select);
      return {
        appearance: style.appearance,
        position: style.backgroundPositionX,
        left: style.paddingLeft,
        right: style.paddingRight,
        height: select.getBoundingClientRect().height,
      };
    });
    expect(arrow).toEqual({
      appearance: "none",
      position: "calc(100% - 20px), calc(100% - 14px)",
      left: "14px",
      right: "40px",
      height: 44,
    });
  });

  test("검색 → 분류·대출 가능 필터 → 상세", async ({ page }) => {
    await freshStart(page, `${BASE}/`);
    await page.getByRole("searchbox", { name: "장서 검색" }).fill("한강");
    await page.getByRole("button", { name: "검색", exact: true }).click();
    await expect(page).toHaveURL(/\/search\?q=/);
    await expect(page.getByRole("heading", { name: /검색 결과 \d+권/ })).toBeVisible();
    await page.getByRole("checkbox", { name: /800 문학/ }).click();
    await expect(page).toHaveURL(/kdc=800/);
    await page.getByRole("checkbox", { name: "지금 빌릴 수 있는 책만" }).click();
    await expect(page).toHaveURL(/available=1/);
    await expect(page.getByRole("checkbox", { name: "지금 빌릴 수 있는 책만" })).toBeChecked();
    await page.getByRole("link", { name: "채식주의자" }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "채식주의자" })).toBeVisible();
    await expect(page.getByRole("table")).toContainText("813.7");
    await expect(page).toHaveTitle("채식주의자 · R0 도서관 검색");
    await expectNoA11yViolations(page);
  });

  test("초성으로 찾는다", async ({ page }) => {
    await freshStart(page, `${BASE}/search?q=${encodeURIComponent("ㅊㅅㅈㅇㅈ")}`);
    await expect(page.getByRole("link", { name: "채식주의자" })).toBeVisible();
  });

  test("없는 쪽 번호로 들어오면 마지막 쪽으로 가는 링크를 준다", async ({ page }) => {
    await freshStart(page, `${BASE}/search?page=999`);
    await expect(page.getByText(/999쪽은 없습니다/)).toBeVisible();
    await expect(page.getByText(/조건에 맞는 책이 없습니다/)).toHaveCount(0);
    await page.getByRole("link", { name: "마지막 쪽으로 가기" }).click();
    await expect(
      page.getByRole("heading", { name: /검색 결과 \d+권 · (\d+)\/\1쪽/ }),
    ).toBeVisible();
  });

  test("서가에 있는 책은 청구기호 쪽지만 인쇄된다", async ({ page }) => {
    await freshStart(page, `${BASE}/search?available=1`);
    await page.locator("section[aria-labelledby=result-title]").getByRole("link").first().click();
    const button = page.getByRole("button", { name: "청구기호 쪽지 인쇄" });
    await expect(button).toBeVisible();
    const slip = page.getByRole("group", { name: "청구기호 쪽지" });
    // 화면에서는 쪽지가 보이지 않는다.
    await expect(slip).toBeHidden();
    // 인쇄 창 대신 표시만 남게 해 두고(인쇄 창이 뜨면 테스트가 멈춤) 인쇄 매체로 바꿔 본다.
    await page.evaluate(() => {
      window.print = () => undefined;
    });
    await button.click();
    await page.emulateMedia({ media: "print" });
    await expect(slip).toBeVisible();
    await expect(slip).toContainText("청구기호");
    await expect(page.getByRole("heading", { level: 1 })).toBeHidden();
    // 인쇄가 끝나면 표시가 지워져 평소의 페이지 인쇄로 돌아간다.
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(slip).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("RSS: /feed.xml이 앱 화면이 아니라 실제 RSS 2.0 문서이고 페이지가 자동으로 알린다", async ({
    page,
  }) => {
    const res = await page.request.get(`${BASE}/feed.xml`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("xml");
    const xml = await res.text();
    expect(xml.startsWith("<?xml")).toBe(true);
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).not.toContain("<!doctype html");
    expect(xml.split("<item>").length - 1).toBeGreaterThanOrEqual(10);
    // 이용자 정보는 피드에 나오지 않는다.
    expect(xml).not.toMatch(/@r0\.example|reader\d/);

    await freshStart(page, `${BASE}/`);
    await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute(
      "href",
      "/feed.xml",
    );
    await expect(page.getByRole("link", { name: "RSS 구독" })).toHaveAttribute("href", "/feed.xml");
  });

  test("이용자로 둘러보기 → 내 서재: 연장·예약 확인", async ({ page }) => {
    await freshStart(page, `${BASE}/login`);
    await page.getByRole("button", { name: "이용자로 둘러보기" }).click();
    await expect(page).toHaveURL(/\/my$/);
    await expect(page.getByRole("heading", { name: /빌린 책 3\/5/ })).toBeVisible();
    await expect(page.getByText("도착했습니다")).toBeVisible();
    const renewable = page
      .getByRole("button", { name: /^연장/ })
      .and(page.locator(":enabled"))
      .first();
    await renewable.click();
    await expect(page.getByRole("status").filter({ hasText: "늘렸습니다" })).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("모두 대출 중인 책은 로그인 후 예약할 수 있다", async ({ page }) => {
    await freshStart(page, `${BASE}/login`);
    await page.getByRole("button", { name: "이용자로 둘러보기" }).click();
    await expect(page).toHaveURL(/\/my$/);
    // 데모 이용자가 이미 대기 예약을 건 책(모두 대출 중)
    await page.goto(`${BASE}/search?q=${encodeURIComponent("어린 왕자")}`);
    await waitForBoot(page);
    await page.getByRole("link", { name: "어린 왕자" }).click();
    await page.getByRole("button", { name: "예약하기" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: /예약했습니다|이미|빌려 간/ }),
    ).toBeVisible();
  });
});
