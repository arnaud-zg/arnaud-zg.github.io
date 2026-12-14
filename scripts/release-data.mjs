// Ships a data refresh in one command, when nothing else waits to be released: writes a dated
// changeset, then runs `pnpm release`. Its version step runs `docs:pin` and `data:refresh`
// (shiplane.yml), and the release PR commits the refreshed data with the changelog line.
// The changeset is never committed: shiplane reads it from disk and `changeset version` consumes it.
// Usage, on an up-to-date main: pnpm release:data
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, rmSync, writeFileSync } from "node:fs";

// Settings: change these, not the steps.
const now = new Date().toLocaleString("sv").slice(0, 16); // "YYYY-MM-DD HH:MM", local time
const date = now.slice(0, 10);
const stamp = now.replace(/[ :]/g, "-").replace(/-(\d\d)$/, "$1"); // YYYY-MM-DD-HHMM
const APP = "portfolio";
const BUMP = "patch";
const CHANGELOG = `The site's figures (npm, GitHub, skills, Substack) and the packages' docs are updated to ${date}.`;
const DIR = ".changeset";
const FILE = `${DIR}/data-${stamp}.md`;

const pending = readdirSync(DIR).filter((name) => name.endsWith(".md") && name !== "README.md");
if (pending.length > 0) {
  console.error(`✖ Changesets already wait to be released: ${pending.join(", ")}`);
  console.error("  Run `pnpm release`: its version step refreshes the data too.");
  process.exit(1);
}

console.info(`▶ Add the changeset: ${FILE}`);
writeFileSync(FILE, `---\n"${APP}": ${BUMP}\n---\n\n${CHANGELOG}\n`);

console.info("▶ Release: pnpm release");
try {
  execFileSync("pnpm", ["release"], { stdio: "inherit" });
} catch {
  // Nothing released: take the changeset back, so the next run starts clean.
  if (existsSync(FILE)) rmSync(FILE);
  process.exit(1);
}
