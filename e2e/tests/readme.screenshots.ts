import { expect, type Page, test } from "@playwright/test";

import { ADMIN_URL, APP_URL, SEARCH_URL } from "../ports.ts";
import { freshStart, waitForBoot } from "./helpers.ts";

// README 스크린샷(docs/screenshots)을 로컬 데모 빌드로 다시 찍는다: pnpm screenshots
// 웹(검색·어드민) 8장은 1440×900 배율 1, 앱 4장은 390×844 배율 2(780×1688)다.
// 앱은 Flutter 웹 빌드(apps/mobile/build/web)가 있을 때만 찍는다(없으면 건너뜀).
// 표지 그림은 YES24에서 받으므로 네트워크가 없으면 생성 표지로 찍힌다.
const SEARCH = SEARCH_URL;
const ADMIN = ADMIN_URL;
const APP = APP_URL;
const OUT = new URL("../../docs/screenshots/", import.meta.url).pathname;

// 화면 여러 개를 차례로 찍으므로 부하가 큰 기기에서도 넉넉하게 둔다.
test.setTimeout(180_000);

/** 그림이 모두 실리고(실패 포함) 글꼴이 준비될 때까지 기다린다. */
async function ready(page: Page) {
  await page.waitForFunction(() => [...document.images].every((image) => image.complete));
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

/** 웹 화면: 진행 중인 전환·애니메이션을 끝 상태로 두고 찍는다. */
async function shoot(page: Page, name: string) {
  await ready(page);
  await page.screenshot({ path: `${OUT}${name}.png`, animations: "disabled" });
}

/** 캔버스(Flutter)는 전환이 끝났는지 DOM으로 알 수 없어, 연속 두 장이 같아질 때까지 기다렸다가 찍는다. */
async function shootWhenStill(page: Page, name: string) {
  let previous = await page.screenshot();
  await expect
    .poll(
      async () => {
        const current = await page.screenshot();
        const still = current.equals(previous);
        previous = current;
        return still;
      },
      { timeout: 20_000, intervals: [300] },
    )
    .toBe(true);
  await page.screenshot({ path: `${OUT}${name}.png` });
}

test.describe("검색 웹", () => {
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

  test("첫 화면·서가 장면", async ({ page }) => {
    await freshStart(page, `${SEARCH}/`);
    await expect(page.getByText(/장서 \d+권 · 아래로/)).toBeVisible();
    await shoot(page, "search-home");

    // 첫 서가 장면(000 총류)으로 내려가 패널이 떠오른 뒤 찍는다.
    await page.locator("#shelf-000").evaluate((scene) => {
      scene.scrollIntoView({ behavior: "instant", block: "start" });
    });
    await expect(page.getByRole("heading", { name: /000 총류/ })).toBeVisible();
    await shoot(page, "search-shelf-scene");
  });

  test("검색 결과", async ({ page }) => {
    await freshStart(page, `${SEARCH}/search?kdc=800`);
    await expect(page.getByRole("heading", { name: /검색 결과 \d+권/ })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /800 문학/ })).toBeChecked();
    // 머리글 바로 아래에 조건 칸이 오도록 내려 결과 목록이 화면에 차게 한다.
    await page.getByText("자료 유형", { exact: true }).evaluate((label) => {
      window.scrollBy({ top: label.getBoundingClientRect().top - 96, behavior: "instant" });
    });
    await shoot(page, "search-results");
  });

  test("책 상세", async ({ page }) => {
    await freshStart(page, `${SEARCH}/books/9788936433598`);
    await expect(page.getByRole("heading", { level: 1, name: "채식주의자" })).toBeVisible();
    await expect(page.getByText("R0-000003")).toBeVisible();
    await shoot(page, "search-book");
  });
});

test.describe("어드민", () => {
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

  test("로그인·대시보드·대출 반납·대화", async ({ page }) => {
    await freshStart(page, `${ADMIN}/login`);
    await expect(page.getByRole("button", { name: "사서로 둘러보기" })).toBeVisible();
    await shoot(page, "admin-login");

    await page.getByRole("button", { name: "사서로 둘러보기" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "오늘의 도서관" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /연체 \d+건/ })).toBeVisible();
    await shoot(page, "admin-dashboard");

    await page.goto(`${ADMIN}/circulation`);
    await waitForBoot(page);
    await expect(page.getByRole("heading", { level: 1, name: "대출·반납 데스크" })).toBeVisible();
    await expect(page.getByText("아직 처리한 일이 없습니다.")).toBeVisible();
    await shoot(page, "admin-circulation");

    await page.goto(`${ADMIN}/messages?patron=patron-01`);
    await waitForBoot(page);
    await expect(page.getByRole("log", { name: "대화 내용" })).toContainText("낭독회");
    await shoot(page, "admin-messages");
  });
});

test.describe("이용자 앱", () => {
  // 동작 줄이기: 화면 전환과 배경 움직임이 멈춰야 "연속 두 장이 같다"로 끝을 알 수 있다.
  test.use({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });

  test("첫 화면·피드·검색·내 서재", async ({ page, request }) => {
    const health = await request.get(`${APP}/health`);
    test.skip(
      (await health.text()) !== "ok",
      "Flutter 웹 빌드가 없습니다(flutter build web --base-href /R0/ --dart-define=R0_DEMO=true --no-web-resources-cdn).",
    );
    const openTab = async (name: RegExp) => {
      await page.getByRole("tab", { name }).or(page.getByRole("button", { name })).first().click();
      // 포인터가 탭 위에 남으면 말풍선(탭 이름)이 같이 찍히므로 화면 구석으로 옮긴다.
      await page.mouse.move(1, 1);
    };

    await page.goto(`${APP}/R0/`);
    await expect(page.getByText(/공개 데모입니다/).first()).toBeVisible({ timeout: 30_000 });
    await shootWhenStill(page, "app-login");

    await page.getByRole("button", { name: "이용자로 둘러보기" }).click();
    await expect(page.getByText(/12월 정기 휴관 안내/).first()).toBeVisible();
    await shootWhenStill(page, "app-feed");

    await openTab(/^검색$/);
    await expect(page.getByText(/검색 결과 \d+권/).first()).toBeVisible();
    await shootWhenStill(page, "app-search");

    await openTab(/내 서재/);
    await expect(page.getByText(/빌린 책 3\/5/).first()).toBeVisible();
    await shootWhenStill(page, "app-shelf");
  });
});
