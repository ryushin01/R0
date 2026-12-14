import { expect, test } from "@playwright/test";

import { HEADERS_URL } from "../ports.ts";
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
