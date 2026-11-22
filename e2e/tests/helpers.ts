import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** WCAG 2.2 AA 규칙으로 axe 검사. 위반이 없어야 한다. */
export async function expectNoA11yViolations(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const summary = result.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`,
  );
  expect(summary).toEqual([]);
}

/** 가로 넘침이 없는지(좁은 화면) */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

/** Playwright는 테스트마다 새 브라우저 문맥(빈 IndexedDB·localStorage)을 주므로 데모 데이터는 늘 시드 상태로 시작한다. */
export async function freshStart(page: Page, url: string) {
  await page.goto(url);
  await waitForBoot(page);
}

/** 데모 백엔드(PGlite 워커·시드)가 준비되어 오프닝 화면이 사라질 때까지 기다린다. */
export async function waitForBoot(page: Page) {
  await expect(page.getByText(/불러오는 중|준비하는 중/).first()).toBeHidden({ timeout: 45_000 });
}
