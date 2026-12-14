import { expect, type Page, test } from "@playwright/test";

import { ADMIN_URL, FALLBACK_URL, HEADERS_URL, SEARCH_URL } from "../ports.ts";
import { expectNoA11yViolations, freshStart, waitForBoot } from "./helpers.ts";

// 바깥 네트워크를 모두 막는다(localhost만 허용). 글꼴·데이터·표지가 모두 저장소 안에서 와야 한다.
// 표지 그림(YES24 이미지)은 요청은 나가지만 막히므로, 책마다 다른 생성 표지로 대신해야 한다.
const SEARCH = SEARCH_URL;
const ADMIN = ADMIN_URL;

let external: string[] = [];

test.beforeEach(async ({ context, page }) => {
  await context.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => route.abort());
  external = [];
  page.on("request", (r) => {
    if (/^https:\/\/image\.yes24\.com\//.test(r.url())) return;
    if (!/^(https?:\/\/(localhost|127\.0\.0\.1)|data:|blob:)/.test(r.url())) external.push(r.url());
  });
});

test.afterEach(() => {
  // 표지 말고는 바깥 요청이 하나도 없어야 한다.
  expect(external).toEqual([]);
});

/** 화면이 내용과 함께 떴는지(제목·글꼴·불러오는 중 안내가 사라짐) */
async function expectFilled(page: Page) {
  await expect(page.locator("main h1").first()).toBeVisible();
  await expect(page.getByText(/불러오는 중/)).toHaveCount(0, { timeout: 20_000 });
  // 검색 웹은 Signika, 어드민은 Overpass가 실려야 한다.
  const family = page.url().startsWith(ADMIN) ? "Overpass Variable" : "Signika Variable";
  expect(await page.evaluate((f) => document.fonts.check(`16px "${f}"`), family)).toBe(true);
}

/** 화면에 보이는 표지 그림이 모두 생성 표지로 바뀌었는지(오프라인이라 YES24 그림은 받지 못함) */
async function expectGeneratedCovers(page: Page, min: number) {
  await expect
    .poll(async () => page.locator("[data-pattern]").count(), { timeout: 15_000 })
    .toBeGreaterThanOrEqual(min);
  // 화면 안에서 깨진 그림(받지 못한 채 남은 img)이 없어야 한다.
  const broken = await page.evaluate(
    () =>
      [...document.images].filter((img) => {
        const r = img.getBoundingClientRect();
        const inView = r.bottom > 0 && r.top < innerHeight;
        return inView && img.complete && img.naturalWidth === 0;
      }).length,
  );
  expect(broken).toBe(0);
}

test.describe("검색 웹(오프라인)", () => {
  test("서버에 닿지 않으면 브라우저 안 데이터로 대신하고 안내한다", async ({ page }) => {
    await freshStart(page, `${FALLBACK_URL}/search?q=%ED%95%9C%EA%B0%95`);
    await expect(
      page.getByRole("status").filter({ hasText: "오프라인 데이터로 표시 중" }),
    ).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: /검색 결과 \d+권/ })).toBeVisible();
    await expectGeneratedCovers(page, 1);
    await expectNoA11yViolations(page);
  });

  test("첫 화면: 분류 서가와 장르 서가가 권수와 함께 뜬다", async ({ page }) => {
    await freshStart(page, `${SEARCH}/`);
    await expectFilled(page);
    await expect(page.getByText(/장서 \d+권 · 아래로/)).toBeVisible();
    await expect(page.getByRole("heading", { name: /800 문학/ })).toBeAttached();
    await expect(page.getByRole("link", { name: /추리/ }).first()).toBeAttached();
    await expectNoA11yViolations(page);
  });

  test("검색 → 분류·분야·대출 가능 필터, 결과마다 생성 표지", async ({ page }) => {
    await freshStart(page, `${SEARCH}/search`);
    await expectFilled(page);
    await expect(page.getByRole("heading", { name: /검색 결과 \d+권/ })).toBeVisible();
    await expectGeneratedCovers(page, 3);
    await page.getByRole("combobox", { name: "분야(장르)" }).selectOption("추리소설");
    await expect(page).toHaveURL(/category=/);
    await page.getByRole("checkbox", { name: /800 문학/ }).click();
    await expect(page).toHaveURL(/kdc=800/);
    await page.getByRole("checkbox", { name: "지금 빌릴 수 있는 책만" }).click();
    await expect(page).toHaveURL(/available=1/);
    await expect(page.getByRole("heading", { name: /검색 결과 [1-9]\d*권/ })).toBeVisible();
    await expectGeneratedCovers(page, 1);
    // 같은 분야(추리소설) 책들도 표지 무늬가 서로 다르다.
    const marks = await page
      .locator(`[data-pattern] svg[viewBox="0 0 200 300"]`)
      .evaluateAll((svgs) => svgs.map((svg) => svg.innerHTML));
    expect(new Set(marks).size).toBe(marks.length);
    await expectNoA11yViolations(page);
  });

  test("음반 검색", async ({ page }) => {
    await freshStart(
      page,
      `${SEARCH}/search?q=${encodeURIComponent("To You My Light")}&kind=music`,
    );
    await expect(page.getByRole("link", { name: "Red Moon: To You My Light" })).toBeVisible();
    await expectGeneratedCovers(page, 1);
  });

  test("초성 검색", async ({ page }) => {
    await freshStart(page, `${SEARCH}/search?q=${encodeURIComponent("ㅊㅅㅈㅇㅈ")}`);
    await expect(page.getByRole("link", { name: "채식주의자" })).toBeVisible();
  });

  test("상세: 생성 표지·복본·같은 저자·분류의 책", async ({ page }) => {
    await freshStart(page, `${SEARCH}/books/9788936433598`);
    await expectFilled(page);
    await expect(page.getByRole("heading", { level: 1, name: "채식주의자" })).toBeVisible();
    await expect(page.getByRole("img", { name: "「채식주의자」 생성 표지" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("table")).toContainText("813.7");
    await expect(page.getByRole("heading", { name: "같은 저자·분류의 책" })).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("로그인 → 내 서재(대출·예약) → 연장", async ({ page }) => {
    await freshStart(page, `${SEARCH}/login`);
    await expectFilled(page);
    await expectNoA11yViolations(page);
    await page.getByRole("button", { name: "이용자로 둘러보기" }).click();
    await expect(page).toHaveURL(/\/my$/);
    await expect(page.getByRole("heading", { name: /빌린 책 3\/5/ })).toBeVisible();
    await expect(page.getByText("도착했습니다")).toBeVisible();
    await page.getByRole("button", { name: /^연장/ }).and(page.locator(":enabled")).first().click();
    await expect(page.getByRole("status").filter({ hasText: "늘렸습니다" })).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("모두 대출 중인 책을 예약한다", async ({ page }) => {
    await freshStart(page, `${SEARCH}/login`);
    await page.getByRole("button", { name: "이용자로 둘러보기" }).click();
    await expect(page).toHaveURL(/\/my$/);
    await page.goto(`${SEARCH}/search?q=${encodeURIComponent("어린 왕자")}`);
    await waitForBoot(page);
    await page.getByRole("link", { name: "어린 왕자" }).click();
    await page.getByRole("button", { name: "예약하기" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: /예약했습니다|이미|빌려 간/ }),
    ).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("배포와 같은 보안 헤더(CSP)로 띄운 빌드도 바깥 없이 생성 표지로 뜬다", async ({ page }) => {
    await freshStart(page, `${HEADERS_URL}/search?q=%ED%95%9C%EA%B0%95`);
    await expectFilled(page);
    await expect(page.getByRole("heading", { name: /검색 결과 \d+권/ })).toBeVisible();
    await expectGeneratedCovers(page, 1);
  });

  test("없는 주소는 안내 화면", async ({ page }) => {
    await freshStart(page, `${SEARCH}/no-such-page`);
    await expect(page.locator("main h1").first()).toBeVisible();
    await expectNoA11yViolations(page);
  });
});

test.describe("어드민(오프라인)", () => {
  async function enter(page: Page) {
    await freshStart(page, `${ADMIN}/login`);
    await expectFilled(page);
    await page.getByRole("button", { name: "사서로 둘러보기" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "오늘의 도서관" })).toBeVisible();
  }

  test("로그인·대시보드", async ({ page }) => {
    await freshStart(page, `${ADMIN}/login`);
    await expectFilled(page);
    await expectNoA11yViolations(page);
    await page.getByRole("button", { name: "사서로 둘러보기" }).click();
    await expect(page.getByRole("heading", { name: /연체 \d+건/ })).toBeVisible();
    await expectNoA11yViolations(page);
  });

  for (const path of [
    "/loans",
    "/reservations",
    "/books",
    "/patrons",
    "/notices",
    "/circulation",
  ]) {
    test(`${path} 목록이 내용과 함께 뜬다`, async ({ page }) => {
      await enter(page);
      await page.goto(`${ADMIN}${path}`);
      await waitForBoot(page);
      await expectFilled(page);
      if (path !== "/circulation")
        await expect(page.locator("tbody tr[data-row-key], li").first()).toBeVisible();
      await expectNoA11yViolations(page);
    });
  }

  test("장서 상세: 생성 표지와 복본", async ({ page }) => {
    await enter(page);
    await page.goto(`${ADMIN}/books/9788936433598`);
    await waitForBoot(page);
    await expect(page.getByRole("img", { name: "「채식주의자」 생성 표지" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(
      page
        .getByRole("row")
        .filter({ hasText: /서가에 있음|대출 중/ })
        .first(),
    ).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("도서 들이기: YES24 없이 스냅숏 후보", async ({ page }) => {
    await enter(page);
    await page.goto(`${ADMIN}/acquisitions`);
    await waitForBoot(page);
    await expect(page.getByText(/스냅숏/).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /들이기$/ }).first()).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test("사서 문의(대화): 실시간 연결과 자동 응답", async ({ page }) => {
    await enter(page);
    await page.goto(`${ADMIN}/messages?patron=patron-01`);
    await waitForBoot(page);
    await expect(page.getByText("실시간 연결됨")).toBeVisible();
    await page.getByRole("textbox", { name: "보낼 메시지" }).fill("오프라인 문의 확인");
    await page.getByRole("button", { name: "보내기", exact: true }).click();
    const log = page.getByRole("log", { name: "대화 내용" });
    await expect(log).toContainText("오프라인 문의 확인");
    await expect(log).toContainText("데모 자동 응답", { timeout: 10_000 });
    await expectNoA11yViolations(page);
  });
});
