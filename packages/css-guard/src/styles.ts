import { dirname, join, relative } from "node:path";

import type { StylesOptions } from "./options.ts";
import { read, walk } from "./files.ts";

export type StylesReport = {
  components: number;
  parts: number;
  classes: number;
  problems: string[];
};

const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

// The classes a sheet styles at the start of a selector: `.card {` or `.card, .tile {`.
const leadingClasses = (css: string) =>
  new Set(
    [...withoutComments(css).matchAll(/(?:^|[},])\s*\.([a-z][\w-]*)\s*(?=[{,])/gm)].map(
      (match) => match[1],
    ),
  );

const styleBlocks = (text: string, which = /<style[^>]*>([\s\S]*?)<\/style>/g) =>
  [...text.matchAll(which)].map((match) => match[1]).join("\n");

// Arguments of :is(), :not() and the like say where a rule applies, not what it styles.
const bare = (selector: string) =>
  selector.replace(/\([^()]*\)/g, "()").replace(/\([^()]*\)/g, "()");
const KEYFRAME = /^(from|to|[\d.]+%)(\s*,\s*(from|to|[\d.]+%))*$/;

/** Each selector of a sheet, as its compounds: `.a > .b:hover` is [".a", ".b:hover"]. */
const selectorsOf = (css: string) =>
  [...withoutComments(css).matchAll(/([^{};]+)\{/g)]
    .map((match) => match[1].trim())
    .filter((selector) => !selector.startsWith("@") && !KEYFRAME.test(selector))
    .flatMap((selector) => bare(selector).split(","))
    .map((selector) =>
      selector
        .trim()
        .split(/\s*[\s>+~]\s*/)
        .filter(Boolean),
    );

const matcherOf = (pattern: string | RegExp) =>
  typeof pattern === "string"
    ? (text: string) => text === pattern
    : (text: string) => pattern.test(text);

/** Checks a design system's styles: each class has one owner, and nobody restyles it. */
export const checkStyles = (options: StylesOptions, root = process.cwd()): StylesReport => {
  const { source, components, sheets, sites, globalStates, statePrefix } = options;
  const at = (path: string) => relative(root, path);
  const src = join(root, source);
  const problems: string[] = [];
  const classesIn = (compound = "") =>
    [...compound.matchAll(/\.([a-z][\w-]*)/g)]
      .map((match) => match[1])
      .filter((name) => !name.startsWith(statePrefix));
  const isGlobalState = (compound: string) => {
    const plain = compound.replace(/::?[\w-]+(\(\))?/g, "");
    return globalStates.map(matcherOf).some((matches) => matches(plain));
  };

  // 1. Each component styles only what it renders, and no two components style the same class.
  const owner = new Map<string, string>();
  const parts = new Set<string>();
  const componentFiles = walk(join(src, components)).filter((file) => file.endsWith(".astro"));
  for (const file of componentFiles) {
    const text = read(file);
    const name = at(file);
    const rendered = text.replace(/<style[\s\S]*?<\/style>/g, "");
    const imported = [...text.matchAll(/import\s+["'](\.{1,2}\/[^"']+\.css)["'];?/g)].map((match) =>
      join(dirname(file), match[1]),
    );
    for (const part of imported) parts.add(at(part));
    const sources: [css: string, from: string][] = [
      [styleBlocks(text, /<style is:global>([\s\S]*?)<\/style>/g), name],
      ...imported.map((part): [string, string] => [read(part), at(part)]),
    ];
    for (const [css, from] of sources)
      for (const selector of selectorsOf(css))
        for (const className of classesIn(selector.at(-1))) {
          const isPart = from !== name;
          // `.tile-${size}` renders tile-1, tile-2: a class built in the markup counts.
          const built =
            /-\d+$/.test(className) && rendered.includes(`${className.replace(/\d+$/, "")}\${`);
          const renders = new RegExp(`[^\\w-]${className}(?![\\w-])`).test(rendered);
          if (!isPart && !built && !renders)
            problems.push(
              `${name} styles .${className}, which it does not render: remove the rule, or render the class`,
            );
          // Only a plain selector claims a class; `.page-head .lede` styles it in its own context.
          if (selector.length > 1) continue;
          const key = isPart ? from : name;
          const claimed = owner.get(className);
          if (claimed === undefined) owner.set(className, key);
          else if (claimed !== key)
            problems.push(
              `.${className} is styled by both ${claimed} and ${key}: one owns it, or both import a shared part`,
            );
        }
  }

  // 2. A global sheet reaches a component's class only under a document-wide state.
  for (const file of walk(join(src, sheets)).filter((path) => path.endsWith(".css")))
    for (const selector of selectorsOf(read(file)))
      for (const className of classesIn(selector.at(-1))) {
        const claimed = owner.get(className);
        if (claimed !== undefined && !selector.slice(0, -1).some(isGlobalState))
          problems.push(
            `${at(file)} styles .${className}, which ${claimed} owns: style it there, or under a global state`,
          );
      }

  // 3. Sites bring no styles: no <style>, and no sheet restyling the system's classes.
  const owned = new Set(
    walk(src)
      .filter((file) => /\.(css|astro)$/.test(file))
      .flatMap((file) => [
        ...leadingClasses(file.endsWith(".css") ? read(file) : styleBlocks(read(file))),
      ]),
  );
  for (const site of sites)
    for (const file of walk(join(root, site))) {
      if (file.endsWith(".astro") && /<style(?! is:inline)/.test(read(file)))
        problems.push(`${at(file)} has a <style>: move its styles into ${source}`);
      if (file.endsWith(".css"))
        for (const className of leadingClasses(read(file)))
          if (owned.has(className))
            problems.push(
              `${at(file)} restyles .${className}, which ${source} owns: change it there, or use a class of the site`,
            );
    }

  return { components: componentFiles.length, parts: parts.size, classes: owner.size, problems };
};
