// Mutation testing, by hand only: `pnpm mutate`, or `pnpm mutate --mutate <file>` for one file.
// It changes the code a little and reruns the tests that reach it; a change no test notices
// survives. Read the survivors for what a player or a visitor would see, not for the score.
// @ts-check

/** @type {import("@stryker-mutator/api/core").PartialStrykerOptions} */
export default {
  testRunner: "tap",
  // The tap runner is the one that runs node:test with the coverage of each test file.
  plugins: ["@stryker-mutator/tap-runner"],
  tap: { testFiles: ["packages/*/test/*.test.ts"] },
  coverageAnalysis: "perTest",
  mutate: [
    "packages/*/src/**/*.{ts,mjs}",
    "!**/*.d.ts",
    // Drawing, sound and haptics: judged by eye and ear, and no test opens a canvas.
    "!packages/mission/src/arcade/adapters/{canvas,pixel,webaudio,vibrate}.*.ts",
    // Wiring to the page: a browser's work, not node:test's.
    "!packages/*/src/**/dom.*.ts",
    "!packages/design/src/{flight,scripts/site,starlight/head}.ts",
    // Data and words: a changed value is a choice, not a defect.
    "!packages/mission/src/campaign/domain/levels/**",
    "!packages/mission/src/arcade/domain/labels.ts",
    "!packages/design/src/components/*.variants.ts",
    // Entry points that only connect the parts.
    "!packages/*/src/{composition,index,links}.ts",
  ],
  ignorePatterns: ["apps", "templates", "dist", ".preview", ".impeccable", ".changeset", ".cache"],
  concurrency: 8,
  reporters: ["clear-text", "progress-append-only", "html", "json"],
  clearTextReporter: {
    allowColor: false,
    reportTests: false,
    logTests: false,
    reportMutants: false,
  },
  htmlReporter: { fileName: ".cache/mutation/report.html" },
  jsonReporter: { fileName: ".cache/mutation/report.json" },
  tempDirName: ".cache/stryker",
  thresholds: { high: 80, low: 60, break: null },
};
