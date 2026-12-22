import { expect, test } from "@playwright/test";

import { HEADERS_URL, STORYBOOK_URL } from "../ports.ts";
import { waitForBoot } from "./helpers.ts";

test("운영과 같은 보안 헤더(CSP)에서도 데모 백엔드·글꼴·워커가 동작한다", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy|Refused to/.test(m.text())) violations.push(m.text());
  });
  const res = await page.goto(`${HEADERS_URL}/search?q=%ED%95%9C%EA%B0%95`);
  expect(res?.headers()["content-security-policy"]).toContain("default-src 'self'");
  expect(res?.headers()["x-content-type-options"]).toBe("nosniff");
  await waitForBoot(page);
  await expect(page.getByRole("heading", { name: /검색 결과 \d+권/ })).toBeVisible();
  expect(violations).toEqual([]);
});

// 배포된 Storybook(/storybook/)도 검색 웹의 _headers를 받는다. 전체 CSP가 Storybook의 인라인 스크립트와
// 같은 출처 iframe을 막아 빈 화면이 되던 것을 막는다(Storybook 서버는 같은 _headers를 /storybook 아래로 붙여 띄움).
test("운영과 같은 보안 헤더에서도 Storybook이 스토리를 그린다", async ({ page, request }) => {
  const health = await request.get(`${STORYBOOK_URL}/health`);
  test.skip((await health.text()) !== "ok", "Storybook 빌드가 없습니다(pnpm build).");
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy|Refused to/.test(m.text())) violations.push(m.text());
  });
  // 관리 화면: 사이드바의 스토리 목록과 미리보기 iframe 안의 스토리가 보여야 한다.
  await page.goto(`${STORYBOOK_URL}/?path=/story/공통-hud-버튼--기본`);
  await expect(page.getByRole("button", { name: /HUD 버튼/ }).first()).toBeVisible();
  const preview = page.frameLocator("#storybook-preview-iframe");
  await expect(preview.locator("#storybook-root > *").first()).toBeVisible();
  expect(violations).toEqual([]);
});
