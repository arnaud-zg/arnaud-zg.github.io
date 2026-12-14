// Ships a data refresh when nothing else waits; `pnpm release` refreshes the data (shiplane.yml).
// Usage, on an up-to-date main: pnpm release:data
import { execFileSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";

// Settings: change these, not the steps.
const APP = "portfolio";
const BUMP = "patch";
const date = new Date().toLocaleDateString("sv"); // YYYY-MM-DD, local time
const CHANGELOG = `The site's figures (npm, GitHub, skills, Substack) and the packages' docs are updated to ${date}.`;
const FILE = "data-refresh.md"; // never committed: `changeset version` consumes it

const pending = readdirSync(".changeset").filter(
  (name) => name.endsWith(".md") && name !== "README.md" && name !== FILE,
);
if (pending.length > 0) {
  console.error(`✖ Changesets already wait to be released: ${pending.join(", ")}`);
  console.error("  Run `pnpm release`: its version step refreshes the data too.");
  process.exit(1);
}

console.info(`▶ Add the changeset: .changeset/${FILE}`);
writeFileSync(`.changeset/${FILE}`, `---\n"${APP}": ${BUMP}\n---\n\n${CHANGELOG}\n`);

console.info("▶ Release: pnpm release");
execFileSync("pnpm", ["release"], { stdio: "inherit" });
