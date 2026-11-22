import { expect, test } from "@playwright/test";

// Flutter 웹 빌드(apps/mobile/build/web, 데모)를 휴대폰 크기로 연다. 빌드가 없으면 건너뛴다.
const BASE = "http://localhost:4175/R0/";

test.beforeEach(async ({ request, context }) => {
  const health = await request.get("http://localhost:4175/health");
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
  await expect(page.getByText(/공개 데모입니다/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "이용자로 둘러보기" }).click();
  await expect(page.getByText(/12월 정기 휴관 안내/)).toBeVisible();
  await page
    .getByRole("tab", { name: /내 서재/ })
    .or(page.getByRole("button", { name: /내 서재/ }))
    .first()
    .click();
  await expect(page.getByText(/빌린 책 3\/5/)).toBeVisible();
  expect(external).toEqual([]);
});
