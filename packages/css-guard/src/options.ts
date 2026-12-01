import { z } from "zod";

// How much a page's CSS may grow past its recorded budget, in percent, before the run fails.
const PRESETS = { relaxed: 5, recommended: 1, strict: 0 } as const;
export type Preset = keyof typeof PRESETS;

const Pattern = z.union([z.string(), z.instanceof(RegExp)]);

const Styles = z.strictObject({
  /** The design system's source folder: the only place styles are written. */
  source: z.string().min(1),
  /** Where its components sit, inside `source`. */
  components: z.string().default("components"),
  /** Where its global sheets sit, inside `source`: tokens, reset, text primitives. */
  sheets: z.string().default("styles"),
  /** Source folders of the sites built on it, which bring no styles of their own. */
  sites: z.array(z.string()).default([]),
  /** Selectors under which a global sheet may reach a component's class. */
  globalStates: z.array(Pattern).default([]),
  /** Classes a component only toggles, such as `is-open`, which anyone may style. */
  statePrefix: z.string().default("is-"),
});

const Budget = z.strictObject({
  /** Each site's name, and the folder its build writes. */
  sites: z.record(z.string(), z.string()),
  /** The recorded sizes, written by `css-guard budget --update`. */
  file: z.string().default("css-budget.json"),
  /** How much a page may grow, in percent, instead of the preset's. */
  growth: z.number().min(0).optional(),
  /** Folder names in a build that hold no pages, such as a search index. */
  skip: z.array(z.string()).default([]),
});

const Config = z.strictObject({
  /** How much a page may grow: `relaxed` 5 %, `recommended` 1 %, `strict` 0 %. */
  preset: z.enum(["relaxed", "recommended", "strict"]).default("recommended"),
  /** Says what is wrong without failing the run. */
  warnOnly: z.boolean().default(false),
  styles: Styles.optional(),
  budget: Budget.optional(),
});

export type CssGuardConfig = z.input<typeof Config>;
export type StylesOptions = z.output<typeof Styles>;
export type BudgetOptions = Omit<z.output<typeof Budget>, "growth"> & { growth: number };
export type ResolvedConfig = Omit<z.output<typeof Config>, "budget"> & {
  budget?: BudgetOptions;
};

/** Types the config file, and completes it in the editor. */
export const defineConfig = (config: CssGuardConfig): CssGuardConfig => config;

const KNOWN: Record<string, string[]> = {
  "": Object.keys(Config.shape),
  styles: Object.keys(Styles.shape),
  budget: Object.keys(Budget.shape),
};

const explain = (issue: z.core.$ZodIssue) => {
  const at = issue.path.join(".");
  if (issue.code === "unrecognized_keys") {
    const known = KNOWN[at] ?? [];
    const where = at ? ` in "${at}"` : "";
    return issue.keys.map((key) => `no option "${key}"${where}, only ${known.join(", ")}`);
  }
  return [`"${at}" ${issue.message.charAt(0).toLowerCase()}${issue.message.slice(1)}`];
};

// A typo would be a rule nobody checks: an unknown or wrong option stops the run, and says why.
export const resolveConfig = (raw: unknown): ResolvedConfig => {
  const parsed = Config.safeParse(raw);
  if (!parsed.success) {
    const lines = parsed.error.issues.flatMap(explain).map((line) => `css-guard: ${line}`);
    throw new Error(lines.join("\n"));
  }
  const { budget, ...config } = parsed.data;
  if (!budget) return config;
  return { ...config, budget: { ...budget, growth: budget.growth ?? PRESETS[config.preset] } };
};
