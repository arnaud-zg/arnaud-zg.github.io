import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import type { BudgetOptions } from "./options.ts";

/** The share of its CSS each site's home page uses, scrolled top to bottom in Chromium. */
export const coverage = async ({ sites }: BudgetOptions, root = process.cwd()) => {
  const playwright = await import("playwright-core").catch(() => undefined);
  if (!playwright)
    throw new Error("css-guard: --coverage needs playwright-core and its Chromium installed");
  const browser = await playwright.chromium.launch();
  const shares: [site: string, percent: number][] = [];
  try {
    for (const [site, dist] of Object.entries(sites)) {
      const home = join(root, dist, "index.html");
      if (!existsSync(home)) continue;
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      await page.coverage.startCSSCoverage();
      await page.goto(pathToFileURL(home).href);
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 400) {
          scrollTo(0, y);
          await new Promise((resume) => setTimeout(resume, 30));
        }
      });
      const entries = await page.coverage.stopCSSCoverage();
      const total = entries.reduce((sum, { text }) => sum + (text ?? "").length, 0);
      const used = entries.reduce(
        (sum, { ranges }) => sum + ranges.reduce((all, { start, end }) => all + end - start, 0),
        0,
      );
      shares.push([site, total ? Math.round((100 * used) / total) : 0]);
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return shares;
};
