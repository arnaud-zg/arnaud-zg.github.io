// Queues a data refresh: opens a PR holding only a dated changeset. You merge it, then run
// `pnpm release`: its version step runs `docs:pin` and `data:refresh` (shiplane.yml).
// Usage: pnpm release:data
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

// Settings: change these, not the steps.
const now = new Date().toLocaleString("sv").slice(0, 16); // "YYYY-MM-DD HH:MM", local time
const date = now.slice(0, 10);
const stamp = now.replace(/[ :]/g, "-").replace(/-(\d\d)$/, "$1"); // YYYY-MM-DD-HHMM, unique per run
const APP = "portfolio";
const BUMP = "patch";
const CHANGELOG = `The site's figures (npm, GitHub, skills, Substack) and the packages' docs are updated to ${date}.`;

const BRANCH = `fix/data-${stamp}`;
const TITLE = `fix(${APP}): refresh the site's data and docs on ${date}`;
const FILE = `.changeset/data-${stamp}.md`;
const run = (command, ...args) => execFileSync(command, args, { stdio: "inherit" });

console.info("▶ Branch from the latest main");
run("git", "fetch", "origin", "main");
run("git", "switch", "-c", BRANCH, "origin/main");

console.info(`▶ Add the changeset: ${FILE}`);
writeFileSync(FILE, `---\n"${APP}": ${BUMP}\n---\n\n${CHANGELOG}\n`);

console.info("▶ Commit, push and open the PR");
run("git", "add", FILE);
run("git", "commit", "-m", TITLE);
run("git", "push", "-u", "origin", "HEAD");
run("gh", "pr", "create", "--title", TITLE, "--body", CHANGELOG);

console.info("\n✔ Merge the PR above, then run: pnpm release");
