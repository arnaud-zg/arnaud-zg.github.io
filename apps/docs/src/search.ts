// What search engines are told about a docs page. Paths are within the docs: `/kit/how-to/`.

const COPY = /^\/(?:zen-mode|presentation-mode)(?=\/)/;
const OLDER_VERSION = /^\/[^/]+\/v\d+(?:\.\d+)*\//;
// Each release again, one by one and as "all since": the changelog page holds them all.
const RELEASE = /\/changelog\/version\//;
const ERROR = /^\/404\b/;

/** Whether a page is for search results, and the address it counts under. */
export const searchOf = (path: string) => ({
  index: ![OLDER_VERSION, RELEASE, ERROR].some((out) => out.test(path)),
  // The same guide without its frame, or as slides.
  canonical: path.replace(COPY, ""),
});

const LENGTH = 160;

/** The first prose of a Markdown page, as plain text: its description when it has none. */
export const leadOf = (markdown: string) => {
  const lead = markdown
    .replace(/^---\n[\s\S]*?\n---\n/, "")
    .replace(/^(`{3,}|~{3,})[\s\S]*?^\1/gm, "")
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    // Not a heading, HTML, a table, a quote, a list or an image.
    .find((block) => block && !/^(?:[#<|>!:]|[-*+]\s|\d+\.\s)/.test(block))
    ?.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*]/g, "")
    .replace(/\s+/g, " ")
    // A last sentence that only announces a list or an example says nothing alone.
    .replace(/(?<=[.!?]) [^.!?]*:$/, "");
  if (!lead || lead.length <= LENGTH) return lead;
  return `${lead.slice(0, LENGTH).replace(/[\s,;:]*\s\S*$/, "")}…`;
};
