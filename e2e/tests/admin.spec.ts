import { expect, type Page, test } from "@playwright/test";

import { ADMIN_URL } from "../ports.ts";
import { expectNoA11yViolations, freshStart, waitForBoot } from "./helpers.ts";

const BASE = ADMIN_URL;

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

  test("사서 메뉴 폭을 키보드·끌기로 조절하고, 다시 열어도 그 폭이 남는다", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await enter(page);
    const handle = page.getByRole("separator", { name: "사서 메뉴 폭 조절" });
    const sider = page.locator("#admin-sider");
    await expect(handle).toHaveAttribute("aria-controls", "admin-sider");
    await expect(handle).toHaveAttribute("aria-valuenow", "232");
    await handle.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(handle).toHaveAttribute("aria-valuenow", "264");
    await expect.poll(async () => (await sider.boundingBox())?.width).toBe(264);
    // 끌어서 넓히기(오른쪽으로 40px)
    const box = await handle.boundingBox();
    if (!box) throw new Error("손잡이가 보이지 않습니다.");
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 40, y, { steps: 4 });
    await page.mouse.up();
    await expect(handle).toHaveAttribute("aria-valuenow", "304");
    await page.reload();
    await waitForBoot(page);
    await expect(page.getByRole("separator", { name: "사서 메뉴 폭 조절" })).toHaveAttribute(
      "aria-valuenow",
      "304",
    );
    await page.getByRole("separator", { name: "사서 메뉴 폭 조절" }).dblclick();
    await expect(page.getByRole("separator", { name: "사서 메뉴 폭 조절" })).toHaveAttribute(
      "aria-valuenow",
      "232",
    );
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

  test("제목의 가운뎃점(·)이 폭을 가진 글자로 보인다", async ({ page }) => {
    await enter(page);
    await page.goto(`${BASE}/circulation`);
    const heading = page.getByRole("heading", { level: 1, name: "대출·반납 데스크" });
    await expect(heading).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    // Overpass의 가운뎃점은 폭이 0인 글리프라 "대출반납"으로 보였다. 글자 상자의 폭을 잰다.
    const width = await heading.evaluate((element) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const index = node.textContent?.indexOf("·") ?? -1;
        if (index < 0) continue;
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        return range.getBoundingClientRect().width;
      }
      return -1;
    });
    expect(width).toBeGreaterThan(2);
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
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoA11yViolations(page);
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

  const AUTO_REPLY = "확인했습니다. 감사합니다! (데모 자동 응답)";

  test("대화: 이용자 답이 조금씩 나타나고 스크린리더에는 전체 글이 한 번에 있다", async ({
    page,
  }) => {
    await enter(page);
    await page.goto(`${BASE}/messages?patron=patron-01`);
    await expect(page.getByText("실시간 연결됨")).toBeVisible();
    await page.getByRole("textbox", { name: "보낼 메시지" }).fill("스트리밍 확인");
    await page.getByRole("button", { name: "보내기", exact: true }).click();
    const log = page.getByRole("log", { name: "대화 내용" });
    // 도착하면 전체 글이 화면 밖 글로 한 번에 들어오고, 보이는 글은 뒤따라 채워져 끝에는 같아진다.
    await expect(log).toContainText(AUTO_REPLY, { timeout: 10_000 });
    const visible = log.locator('[aria-hidden="true"]').last();
    await expect(visible).toHaveText(AUTO_REPLY, { timeout: 5_000 });
    await expectNoA11yViolations(page);
  });

  test("대화: 동작 줄이기를 켜면 이용자 답이 처음부터 전체로 보인다", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await enter(page);
    await page.goto(`${BASE}/messages?patron=patron-01`);
    await expect(page.getByText("실시간 연결됨")).toBeVisible();
    await page.getByRole("textbox", { name: "보낼 메시지" }).fill("동작 줄이기 확인");
    await page.getByRole("button", { name: "보내기", exact: true }).click();
    const log = page.getByRole("log", { name: "대화 내용" });
    await expect(log).toContainText(AUTO_REPLY, { timeout: 10_000 });
    await expect(log.locator('[aria-hidden="true"]').last()).toHaveText(AUTO_REPLY, {
      timeout: 500,
    });
  });

  for (const path of ["/loans", "/reservations", "/books", "/patrons", "/notices"]) {
    test(`${path} 화면이 비지 않고 axe 위반이 없다`, async ({ page }) => {
      await enter(page);
      await page.goto(`${BASE}${path}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("tbody tr[data-row-key], li").first()).toBeVisible();
      await expectNoA11yViolations(page);
    });
  }
});
