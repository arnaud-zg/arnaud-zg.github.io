#!/usr/bin/env node
import { parseArgs } from "node:util";

import type { Command } from "./run.ts";
import { COMMANDS, run } from "./run.ts";

const HELP = `Usage: css-guard [styles] [budget] [options]

  styles      each class styled by one component, and no site restyling it
  budget      no built page shipping more CSS than its recorded budget
              (no command runs both)

Options:
  --update        record every page's size as its new budget
  --coverage      also print the share of its CSS each home page uses
  --config <file> the config, css-guard.config.mjs by default
  --help          show this help`;

const isCommand = (word: string): word is Command => COMMANDS.some((command) => command === word);

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      update: { type: "boolean" },
      coverage: { type: "boolean" },
      config: { type: "string" },
      help: { type: "boolean" },
    },
  });
  if (values.help) {
    console.info(HELP);
    process.exit(0);
  }
  const unknown = positionals.find((word) => !isCommand(word));
  if (unknown) throw new Error(`css-guard: no command "${unknown}", only ${COMMANDS.join(", ")}`);
  const commands = positionals.filter(isCommand);
  const passed = await run({ ...values, commands: commands.length ? commands : COMMANDS });
  process.exitCode = passed ? 0 : 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
