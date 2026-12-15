// pnpm release:data: ships a data refresh when nothing else waits to be released.
// Run it on an up-to-date main: it ships the preview. Then `pnpm release promote` refreshes the data
// in the release PR (shiplane.yml) and ships production.

import { execFileSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";

// ── Settings: change these, not the steps ──────────────────────────────────────────────────────
const today = new Date().toLocaleDateString("sv"); // YYYY-MM-DD, local time

const APP = "portfolio"; // the app that ships
const BUMP = "patch";
const CHANGELOG = `The site's figures (npm, GitHub, skills, Substack) and the packages' docs are updated to ${today}.`;
const CHANGESET = ".changeset/data-refresh.md"; // never committed: the release consumes it

// ── Steps ──────────────────────────────────────────────────────────────────────────────────────
stopIfOtherChangesetsWait();
writeChangeset();
release();

function stopIfOtherChangesetsWait() {
  const ours = CHANGESET.split("/").pop();
  const waiting = readdirSync(".changeset").filter(
    (name) => name.endsWith(".md") && name !== "README.md" && name !== ours,
  );
  if (waiting.length === 0) return;

  console.error(`✖ Changesets already wait to be released: ${waiting.join(", ")}`);
  console.error(
    "  Run `pnpm release`, then `pnpm release promote` instead: it refreshes the data too.",
  );
  process.exit(1);
}

function writeChangeset() {
  console.info(`▶ Write ${CHANGESET}`);
  writeFileSync(CHANGESET, `---\n"${APP}": ${BUMP}\n---\n\n${CHANGELOG}\n`);
}

function release() {
  console.info("▶ Run pnpm release");
  try {
    execFileSync("pnpm", ["release"], { stdio: "inherit" });
  } catch {
    process.exit(1); // shiplane already said why
  }
}
