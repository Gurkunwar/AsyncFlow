import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

const brief = ({ id, nodes }: { id: string; nodes: { html: string; failureSummary?: string }[] }) => ({
  id,
  where: nodes.slice(0, 8).map((node) => `${node.html.slice(0, 160)} ${id === "color-contrast" ? (/contrast of [^)]*\)/.exec(node.failureSummary ?? "")?.[0] ?? "") : ""}`),
});

/** What every page must pass: no accessibility violations, readable in both themes, one h1, nothing wider than the screen. */
export async function checkPage(page: Page) {
  await expect(page.locator("h1")).toHaveCount(1);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(violations.map(brief)).toEqual([]);

  const before = await page.evaluate(() => {
    const root = document.documentElement;
    const theme = root.dataset.theme;
    root.dataset.theme = theme === "light" ? "dark" : "light";
    return theme;
  });
  await page.waitForTimeout(100); // colours that transition
  const otherTheme = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  expect(otherTheme.violations.map(brief)).toEqual([]);
  await page.evaluate((theme) => (theme ? (document.documentElement.dataset.theme = theme) : delete document.documentElement.dataset.theme), before);

  const tooWide = await page.evaluate(() => {
    // overflow-x: clip hides the problem, so switch it off to measure
    for (const element of [document.documentElement, document.body]) element.style.overflowX = "visible";
    return document.documentElement.scrollWidth - window.innerWidth;
  });
  expect(tooWide).toBeLessThanOrEqual(0);
}
