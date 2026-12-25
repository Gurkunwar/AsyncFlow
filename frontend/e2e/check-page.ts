import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** What every page must pass: no accessibility violations, one h1, nothing wider than the screen. */
export async function checkPage(page: Page) {
  await expect(page.locator("h1")).toHaveCount(1);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(violations.map(({ id, nodes }) => ({ id, where: nodes.slice(0, 3).map((node) => node.html.slice(0, 160)) }))).toEqual([]);
  const tooWide = await page.evaluate(() => {
    // overflow-x: clip hides the problem, so switch it off to measure
    for (const element of [document.documentElement, document.body]) element.style.overflowX = "visible";
    return document.documentElement.scrollWidth - window.innerWidth;
  });
  expect(tooWide).toBeLessThanOrEqual(0);
}
