import { expect, type Locator, type Page, test } from "@playwright/test";
import * as z from "zod/mini";

import { ADMIN_URL, SEARCH_URL, STORYBOOK_URL } from "../ports.ts";
import { freshStart, waitForBoot } from "./helpers.ts";

// 시각 회귀: 검색 웹·어드민 주요 화면(데스크톱·모바일)과 Storybook 스토리를 기준 이미지와 비교한다.
// 기준 이미지는 CI와 같은 Linux(Playwright 공식 Docker 이미지)에서 만든다: pnpm visual:update
// 글꼴 렌더링이 OS마다 달라 macOS·Windows에서는 건너뛴다(pnpm visual:docker로 같은 환경에서 돌림).
test.skip(process.platform !== "linux", "기준 이미지는 Linux에서 만듭니다(pnpm visual:docker).");

const SEARCH = SEARCH_URL;
const ADMIN = ADMIN_URL;
const STORYBOOK = STORYBOOK_URL;

test.use({ reducedMotion: "reduce", colorScheme: "dark" });

test.beforeEach(async ({ context }) => {
  // 표지 그림(YES24)을 막아 늘 같은 생성 표지가 보이게 한다.
  await context.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => route.abort());
});

/** 날짜·시각처럼 실행할 때마다 바뀌는 글자를 가린다. */
function volatile(page: Page) {
  return [
    page.getByText(
      /\d{4}[.-]\s?\d{1,2}[.-]\s?\d{1,2}|\d{1,2}월\s?\d{1,2}일|\d{1,2}:\d{2}|\d+(분|시간|일) 전/,
    ),
    page.locator("time"),
  ];
}

async function snap(page: Page, name: string, extraMask: Locator[] = []) {
  // 글꼴이 모두 실리고 레이아웃이 멈출 때까지 기다린다.
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(`${name}.png`, {
    animations: "disabled",
    caret: "hide",
    mask: [...volatile(page), ...extraMask],
    maxDiffPixelRatio: 0.01,
  });
}

test.describe("검색 웹", () => {
  test("첫 화면", async ({ page }) => {
    await freshStart(page, `${SEARCH}/`);
    await expect(page.getByText(/장서 \d+권 · 아래로/)).toBeVisible();
    await snap(page, "search-home");
  });

  test("검색 결과(분야 필터)", async ({ page }) => {
    await freshStart(page, `${SEARCH}/search?category=${encodeURIComponent("추리소설")}`);
    await expect(page.getByRole("heading", { name: /검색 결과 \d+권/ })).toBeVisible();
    await expect(page.locator("[data-pattern]").first()).toBeVisible();
    await snap(page, "search-results");
  });

  test("책 상세", async ({ page }) => {
    await freshStart(page, `${SEARCH}/books/9788936433598`);
    await expect(page.getByRole("img", { name: "「채식주의자」 생성 표지" })).toBeVisible();
    await snap(page, "search-book");
  });

  test("로그인", async ({ page }) => {
    await freshStart(page, `${SEARCH}/login`);
    await expect(page.getByRole("button", { name: "이용자로 둘러보기" })).toBeVisible();
    await snap(page, "search-login");
  });

  test("내 서재", async ({ page }) => {
    await freshStart(page, `${SEARCH}/login`);
    await page.getByRole("button", { name: "이용자로 둘러보기" }).click();
    await expect(page.getByRole("heading", { name: /빌린 책 3\/5/ })).toBeVisible();
    // 예약 목록도 다 불러온 뒤 비교한다(대출 목록보다 늦게 올 수 있음).
    await expect(page.getByText("도착했습니다")).toBeVisible();
    await snap(page, "search-my");
  });

  test("없는 주소", async ({ page }) => {
    await freshStart(page, `${SEARCH}/no-such-page`);
    await expect(page.locator("main h1").first()).toBeVisible();
    await snap(page, "search-404");
  });
});

test.describe("어드민", () => {
  async function enter(page: Page) {
    await freshStart(page, `${ADMIN}/login`);
    await page.getByRole("button", { name: "사서로 둘러보기" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "오늘의 도서관" })).toBeVisible();
  }

  test("로그인", async ({ page }) => {
    await freshStart(page, `${ADMIN}/login`);
    await expect(page.getByRole("button", { name: "사서로 둘러보기" })).toBeVisible();
    await snap(page, "admin-login");
  });

  test("대시보드", async ({ page }) => {
    await enter(page);
    await expect(page.getByRole("heading", { name: /연체 \d+건/ })).toBeVisible();
    // '최근 14일 대출' 차트는 오늘을 기준으로 날짜 축과 막대 높이가 날마다 바뀌므로 카드 전체를 가린다.
    await snap(page, "admin-dashboard", [
      page.locator(".ant-card").filter({ hasText: "최근 14일 대출" }),
    ]);
  });

  // 대출 현황 표는 데모 시드가 지금 시각으로 만든 대출일·반납 예정일(D-n)을 보여 준다. 날짜 글자 길이
  // ("11월 7일"·"11월 27일")가 시각에 따라 바뀌면 화면 밖 열까지 포함해 열 너비가 달라지므로 표 전체를 가린다.
  for (const [path, name, timeDependentTable] of [
    ["/books", "admin-books", false],
    ["/loans", "admin-loans", true],
    ["/books/9788936433598", "admin-book", false],
  ] as const) {
    test(name, async ({ page }) => {
      await enter(page);
      await page.goto(`${ADMIN}${path}`);
      await waitForBoot(page);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("tbody tr[data-row-key]").first()).toBeVisible();
      await snap(page, name, timeDependentTable ? [page.getByRole("table")] : []);
    });
  }
});

const storyIndex = z.object({
  entries: z.record(z.string(), z.object({ id: z.string(), type: z.string() })),
});

test.describe("Storybook 스토리", () => {
  test("모든 스토리", async ({ page, request }, info) => {
    test.skip(info.project.name !== "visual", "스토리는 데스크톱에서만 비교합니다.");
    test.setTimeout(240_000);
    const health = await request.get(`${STORYBOOK}/health`);
    test.skip((await health.text()) !== "ok", "Storybook 빌드가 없습니다(pnpm build).");
    const index = storyIndex.parse(await (await request.get(`${STORYBOOK}/index.json`)).json());
    const stories = Object.values(index.entries).filter((e) => e.type === "story");
    expect(stories.length).toBeGreaterThan(10);
    for (const story of stories) {
      await page.goto(`${STORYBOOK}/iframe.html?id=${story.id}&viewMode=story`);
      await page.locator("#storybook-root > *").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await expect.soft(page).toHaveScreenshot(`story-${story.id}.png`, {
        animations: "disabled",
        caret: "hide",
        maxDiffPixelRatio: 0.01,
      });
    }
  });
});
