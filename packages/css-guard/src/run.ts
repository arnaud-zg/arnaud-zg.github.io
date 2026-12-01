import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { styleText } from "node:util";

import type { ResolvedConfig } from "./options.ts";
import type { Line } from "./report.ts";
import { compare, measure, readBudget, writeBudget } from "./budget.ts";
import { coverage } from "./coverage.ts";
import { resolveConfig } from "./options.ts";
import { budgetFailures, budgetSummary, budgetTable, stylesSummary } from "./report.ts";
import { checkStyles } from "./styles.ts";

export const COMMANDS = ["styles", "budget"] as const;
export type Command = (typeof COMMANDS)[number];
export const CONFIG_FILES = ["css-guard.config.mjs", "css-guard.config.ts", "css-guard.config.js"];

export type Logger = { log(text: string): void; error(text: string): void };
export type RunOptions = {
  commands: readonly Command[];
  root?: string;
  config?: string;
  update?: boolean;
  coverage?: boolean;
  logger?: Logger;
};

/** Finds the config file, imports it and checks every option. */
export const loadConfig = async (root: string, file?: string): Promise<ResolvedConfig> => {
  const path = file
    ? join(root, file)
    : CONFIG_FILES.map((name) => join(root, name)).find(existsSync);
  if (!path || !existsSync(path))
    throw new Error(
      `css-guard: no config found: add ${CONFIG_FILES[0]} to ${root}, or pass --config <file>`,
    );
  const loaded: unknown = await import(pathToFileURL(path).href);
  const raw =
    typeof loaded === "object" && loaded !== null && "default" in loaded ? loaded.default : loaded;
  return resolveConfig(raw);
};

/** Runs the asked checks, prints what it finds, and says whether the run passed. */
export const run = async (options: RunOptions): Promise<boolean> => {
  const root = options.root ?? process.cwd();
  const logger = options.logger ?? console;
  const say = ({ color, text }: Line) => logger.log(styleText(color, text));
  const config = await loadConfig(root, options.config);
  const problems: string[] = [];

  for (const command of options.commands) {
    if (command === "styles") {
      if (!config.styles)
        throw new Error('css-guard: "styles" needs a `styles` entry in the config');
      const report = checkStyles(config.styles, root);
      say(stylesSummary(report));
      problems.push(...report.problems);
    }
    if (command === "budget") {
      const budget = config.budget;
      if (!budget) throw new Error('css-guard: "budget" needs a `budget` entry in the config');
      const pages = measure(budget, root);
      const count = Object.keys(pages).length;
      if (!count) {
        const dirs = Object.values(budget.sites).join(", ");
        problems.push(`no built page in ${dirs}: build the sites first`);
        continue;
      }
      const file = join(root, budget.file);
      if (options.update) {
        writeBudget(file, pages);
        say({ color: "green", text: `✓ CSS budget recorded for ${count} pages in ${budget.file}` });
        continue;
      }
      const rows = compare(pages, readBudget(file), budget.growth);
      logger.log(`\n CSS per page, gzipped (${config.preset}: may grow ${budget.growth} %)`);
      for (const line of budgetTable(rows)) logger.log(line);
      say(budgetSummary(rows));
      problems.push(...budgetFailures(rows, budget.growth));
      if (options.coverage)
        for (const [site, share] of await coverage(budget, root))
          logger.log(`  ${site}:/ uses ${share} % of its CSS`);
    }
  }

  for (const problem of problems)
    logger.error(config.warnOnly ? `WARNING: ${problem}` : `ERROR: ${problem}`);
  return config.warnOnly || problems.length === 0;
};
