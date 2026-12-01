import { existsSync, writeFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { gzipSync } from "node:zlib";
import { z } from "zod";

import type { BudgetOptions } from "./options.ts";
import { read, walk } from "./files.ts";

export type Size = { raw: number; gzip: number };
export type Sizes = Record<string, Size>;
export type PageBudget = {
  page: string;
  now: Size;
  /** The recorded size; none for a page the budget has not seen. */
  was?: Size;
  /** The gzipped size it may reach. */
  limit?: number;
  over: boolean;
};

const Recorded = z.record(z.string(), z.object({ raw: z.number(), gzip: z.number() }));

// A page's CSS is its inlined <style> blocks plus the local sheets it links.
const cssOf = (html: string, sheets: Map<string, string>) => {
  const inline = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  const linked = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)]
    .map((match) => match[0].match(/href="([^"]+)"/)?.[1] ?? "")
    .filter((href) => href && !/^(https?:)?\/\//.test(href))
    // A link may carry a base path the build does not: the sheet is found by its name.
    .map((href) => {
      const path = sheets.get(basename(href.split(/[?#]/)[0] ?? ""));
      return path ? read(path) : "";
    });
  const css = [...inline, ...linked].join("\n");
  return { raw: Buffer.byteLength(css), gzip: gzipSync(css, { level: 9 }).length };
};

/** The CSS each built page ships, by `site:/path/`, in a fixed order. */
export const measure = ({ sites, skip }: BudgetOptions, root = process.cwd()): Sizes => {
  const pages = Object.entries(sites).flatMap(([site, dist]) => {
    const dir = join(root, dist);
    const files = walk(dir, skip);
    const sheets = new Map(files.filter((f) => f.endsWith(".css")).map((f) => [basename(f), f]));
    return files
      .filter((file) => file.endsWith(".html"))
      .map((file): [string, Size] => {
        const path = relative(dir, file)
          .split("\\")
          .join("/")
          .replace(/index\.html$/, "");
        return [`${site}:/${path}`, cssOf(read(file), sheets)];
      });
  });
  // By page, a key no build changes: the recorded file keeps its order.
  return Object.fromEntries(pages.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
};

export const readBudget = (file: string): Sizes =>
  existsSync(file) ? Recorded.parse(JSON.parse(read(file))) : {};

export const writeBudget = (file: string, pages: Sizes) =>
  writeFileSync(file, `${JSON.stringify(pages, null, 2)}\n`);

/** Each page against its recorded size: over when it grew past `growth` percent. */
export const compare = (pages: Sizes, recorded: Sizes, growth: number): PageBudget[] =>
  Object.entries(pages).map(([page, now]) => {
    const was = Object.hasOwn(recorded, page) ? recorded[page] : undefined;
    if (!was) return { page, now, over: false };
    const limit = Math.floor(was.gzip * (1 + growth / 100));
    return { page, now, was, limit, over: now.gzip > limit };
  });
