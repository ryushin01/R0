import { expect, test } from "@playwright/test";

import { APP_URL } from "../ports.ts";

// Flutter 웹 빌드(apps/mobile/build/web, 데모)를 휴대폰 크기로 연다. 빌드가 없으면 건너뛴다.
const BASE = `${APP_URL}/R0/`;

test.beforeEach(async ({ request, context }) => {
  const health = await request.get(`${APP_URL}/health`);
  test.skip(
    (await health.text()) !== "ok",
    "Flutter 웹 빌드가 없습니다(flutter build web --base-href /R0/ --dart-define=R0_DEMO=true).",
  );
  // 바깥 네트워크를 막아도(오프라인) 앱이 떠야 한다.
  await context.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => route.abort());
});

test("이용자 앱: 데모 안내 → 이용자로 둘러보기 → 피드·내 서재, 바깥 요청 없음", async ({
  page,
}) => {
  const external: string[] = [];
  page.on("request", (r) => {
    // 표지 그림(YES24 이미지)만 바깥에서 받는다. 위에서 막아도 기본 썸네일로 대신해 화면은 떠야 한다.
    if (/^https:\/\/image\.yes24\.com\//.test(r.url())) return;
    if (!/^(https?:\/\/(localhost|127\.0\.0\.1)|data:|blob:)/.test(r.url())) external.push(r.url());
  });
  await page.goto(BASE);
  await expect(page).toHaveTitle("R0 도서관 앱");
  await expect(page.getByText(/공개 데모입니다/).first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "이용자로 둘러보기" }).click();
  await expect(page.getByText(/12월 정기 휴관 안내/)).toBeVisible();
  await page
    .getByRole("tab", { name: /내 서재/ })
    .or(page.getByRole("button", { name: /내 서재/ }))
    .first()
    .click();
  await expect(page.getByText(/빌린 책 3\/5/)).toBeVisible();

  // 검색 → 상세: 표지 그림을 받지 못하므로 생성 표지가 보인다.
  await page
    .getByRole("tab", { name: /검색/ })
    .or(page.getByRole("button", { name: /^검색$/ }))
    .first()
    .click();
  const first = page
    .getByRole("button", { name: /채식주의자, 한강/ })
    .or(page.getByText(/채식주의자, 한강/))
    .first();
  await page.getByRole("textbox", { name: "장서 검색" }).fill("채식주의자");
  await page.keyboard.press("Enter");
  await first.click();
  await expect(page.getByRole("img", { name: "「채식주의자」 생성 표지" })).toBeVisible({
    timeout: 15_000,
  });
  await page.goBack();

  // 사서 문의(대화): 데모 대화가 보인다.
  await page
    .getByRole("tab", { name: /대화/ })
    .or(page.getByRole("button", { name: /^대화$/ }))
    .first()
    .click();
  await expect(page.getByRole("textbox", { name: "보낼 메시지" })).toBeVisible();
  expect(external).toEqual([]);
});

test("이용자 앱: 당겨서 새로 고침(터치)과 새로 고침 버튼이 소식을 다시 불러오고 끝을 알린다", async ({
  page,
}) => {
  await page.goto(BASE);
  await expect(page.getByText(/공개 데모입니다/).first()).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "이용자로 둘러보기" }).click();
  await expect(page.getByText(/12월 정기 휴관 안내/)).toBeVisible();

  // Flutter 웹은 스크린리더 알림을 aria-live 요소(flt-announcement-polite)에 잠깐 적었다가 지운다.
  // 놓치지 않게 적힌 글을 모두 모아 두고, 지금까지 "새로 고쳤습니다"가 몇 번 나왔는지 센다.
  await expect(page.locator("flt-announcement-polite")).toBeAttached();
  const log = await page.evaluateHandle(() => {
    const seen: string[] = [];
    const region = document.querySelector("flt-announcement-polite");
    if (region)
      new MutationObserver(() => {
        const text = region.textContent.trim();
        if (text) seen.push(text);
      }).observe(region, { childList: true, characterData: true, subtree: true });
    return seen;
  });
  const done = () => log.evaluate((seen) => seen.filter((t) => t === "새로 고쳤습니다").length);

  // 버튼 대안: 당김 제스처를 쓸 수 없어도 같은 새로 고침을 부른다.
  await page.getByRole("button", { name: "새로 고침" }).first().click();
  await expect.poll(done).toBe(1);
  expect(await log.evaluate((seen) => seen)).toContain("새로 고치는 중");
  await expect(page.getByText(/12월 정기 휴관 안내/)).toBeVisible();

  // 손가락으로 맨 위에서 아래로 당긴다(CDP 터치 입력).
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: y === undefined ? [] : [{ x: 200, y }],
    });
  // macOS에서는 Flutter가 고무줄(bounce) 스크롤을 써 당긴 거리의 일부만 움직이므로 화면 높이만큼 길게 당긴다.
  await touch("touchStart", 130);
  for (let y = 150; y <= 830; y += 20) {
    await touch("touchMove", y);
    // 프레임마다 한 번씩 움직여야 Flutter가 끌기로 알아본다.
    await page.waitForTimeout(16);
  }
  await touch("touchEnd");
  await expect.poll(done).toBe(2);
  await expect(page.getByText(/12월 정기 휴관 안내/)).toBeVisible();
});
