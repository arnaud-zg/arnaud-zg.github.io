// Ships a data refresh: a PR holding only a dated changeset, merged once CI passes.
// Then run `pnpm release`: its version step runs `docs:pin` and `data:refresh` (shiplane.yml).
// Usage: pnpm release:data
import { execFileSync } from "node:child_process";

// Settings: change these, not the steps.
const now = new Date().toLocaleString("sv").slice(0, 16); // "YYYY-MM-DD HH:MM", local time
const date = now.slice(0, 10);
const stamp = now.replace(/[ :]/g, "-").replace(/-(\d\d)$/, "$1"); // YYYY-MM-DD-HHMM, unique per run
const APP = "portfolio";
const BUMP = "patch";
const BRANCH = `fix/data-${stamp}`;
const TITLE = `fix(${APP}): refresh the site's data and docs on ${date}`;
const CHANGELOG = `The site's figures (npm, GitHub, skills, Substack) and the packages' docs are updated to ${date}.`;
const CI_START_SECONDS = 20; // time for CI to register its checks before we watch them

// Steps, run in order; the first failure stops the script.
const steps = [
  ["Update main", "git", ["switch", "main"]],
  ["", "git", ["pull", "--ff-only"]],
  ["Create the branch", "git", ["switch", "-c", BRANCH]],
  ["Add the changeset", "pnpm", ["changeset", "add", `--${BUMP}`, APP, "-m", CHANGELOG]],
  ["Commit", "git", ["add", ".changeset"]],
  ["", "git", ["commit", "-m", TITLE]],
  ["Push", "git", ["push", "-u", "origin", "HEAD"]],
  ["Open the PR", "gh", ["pr", "create", "--title", TITLE, "--body", CHANGELOG]],
  ["Wait for CI", "sleep", [String(CI_START_SECONDS)]],
  ["", "gh", ["pr", "checks", "--watch"]],
  ["Merge", "gh", ["pr", "merge", "--squash", "--delete-branch"]],
  ["Back to main", "git", ["switch", "main"]],
  ["", "git", ["pull", "--ff-only"]],
];

for (const [label, command, args] of steps) {
  if (label) console.info(`\n▶ ${label}`);
  execFileSync(command, args, { stdio: "inherit" });
}
console.info("\n✔ Merged. Now run: pnpm release");
