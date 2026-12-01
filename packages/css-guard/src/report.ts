import { styleText } from "node:util";

import type { PageBudget } from "./budget.ts";
import type { StylesReport } from "./styles.ts";

export type Line = { color: "green" | "yellow" | "red" | "gray"; text: string };

export const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

const changeOf = ({ now, was }: PageBudget) => {
  if (!was) return "new";
  const change = ((now.gzip - was.gzip) / was.gzip) * 100;
  return `${change > 0 ? "+" : ""}${change.toFixed(1)} %`;
};
const colorOf = (row: PageBudget): Line["color"] => {
  if (row.over) return "red";
  return !row.was || row.now.gzip > row.was.gzip ? "yellow" : "green";
};

const HEAD = ["Page", "Gzipped", "Budget", "Change"];

/** The table Jest prints for coverage: one row per page, coloured by how it fares. */
export const budgetTable = (rows: PageBudget[]): string[] => {
  const cells = rows.map((row) => [
    row.page,
    kb(row.now.gzip),
    row.limit === undefined ? "-" : kb(row.limit),
    changeOf(row),
  ]);
  const widths = HEAD.map((head, column) =>
    Math.max(head.length, ...cells.map((row) => (row[column] ?? "").length)),
  );
  const pad = (row: string[]) =>
    row.map((cell, column) =>
      column === 0 ? cell.padEnd(widths[column] ?? 0) : cell.padStart(widths[column] ?? 0),
    );
  const rule = widths.map((width) => "-".repeat(width)).join("-|-");
  const body = rows.map((row, index) =>
    styleText(colorOf(row), pad(cells[index] ?? []).join(" | ")),
  );
  return [rule, pad(HEAD).join(" | "), rule, ...body, rule];
};

/** What it takes to pass, one line per page over its budget. */
export const budgetFailures = (rows: PageBudget[], growth: number): string[] =>
  rows.flatMap(({ page, now, was, limit, over }) =>
    over && was && limit !== undefined
      ? `${page} ships ${kb(now.gzip)} of CSS, ${kb(now.gzip - limit)} over its budget of ${kb(limit)} (${kb(was.gzip)} + ${growth} %): cut it, or record it with \`css-guard budget --update\``
      : [],
  );

export const budgetSummary = (rows: PageBudget[]): Line => {
  const added = rows.filter(({ was }) => !was).length;
  const news = added ? `, ${added} new: record ${added === 1 ? "it" : "them"} with --update` : "";
  const over = rows.filter(({ over }) => over).length;
  return over
    ? { color: "red", text: `✗ CSS budget: ${over} of ${rows.length} pages over${news}` }
    : {
        color: added ? "yellow" : "green",
        text: `✓ CSS budget: ${rows.length} pages within${news}`,
      };
};

export const stylesSummary = ({ components, parts, classes, problems }: StylesReport): Line =>
  problems.length
    ? {
        color: "red",
        text: `✗ Styles: ${problems.length} broken ${problems.length === 1 ? "rule" : "rules"}`,
      }
    : {
        color: "green",
        text: `✓ Styles: ${classes} classes, each owned once, across ${components} components and ${parts} shared parts`,
      };
