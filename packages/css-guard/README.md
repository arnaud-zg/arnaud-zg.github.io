# css-guard

**Keeps a design system's CSS owned and small: each class styled by one component, no site restyling
it, and no page shipping more CSS than its budget.** Unhashed, global styles stay as safe as scoped
ones, without the bytes hashing costs.

```text
✓ Styles: 173 classes, each owned once, across 51 components and 7 shared parts

 CSS per page, gzipped (recommended: may grow 1 %)
----------------|---------|---------|--------
Page            | Gzipped |  Budget | Change
----------------|---------|---------|--------
portfolio:/     | 12.4 KB | 12.4 KB | +0.6 %
portfolio:/cv/  |  9.1 KB |  8.9 KB | +2.3 %
sub-site:/      |  6.0 KB |       - |    new
----------------|---------|---------|--------
✗ CSS budget: 1 of 3 pages over, 1 new: record it with --update
ERROR: portfolio:/cv/ ships 9.1 KB of CSS, 0.2 KB over its budget of 8.9 KB (8.8 KB + 1 %): cut it, or record it with `css-guard budget --update`
```

| Check    | Fails when                                                                               | Runs             |
| -------- | ---------------------------------------------------------------------------------------- | ---------------- |
| `styles` | a class has two owners, a component styles what it does not render, a site brings styles | before the build |
| `budget` | a built page ships more gzipped CSS than its recorded size allows                        | after the build  |

## Add it to a project

Add `"@arnaud-zg/css-guard": "workspace:*"` to `devDependencies`, then a `css-guard.config.mjs` (or
`.ts`) at the root:

```js
// @ts-check
import { defineConfig } from "@arnaud-zg/css-guard";

export default defineConfig({
  styles: { source: "packages/design/src", sites: ["apps/site/src"] },
  budget: { sites: { site: "apps/site/dist" } },
});
```

And two scripts:

```json
"check": "css-guard styles",
"build": "astro build && css-guard budget"
```

Record the first budget with `css-guard budget --update`, after a build.

## Pick a preset

A preset sets how much a page's CSS may grow past its recorded size. **A page past it fails the
run.**

| Preset                      | For                                | May grow |
| --------------------------- | ---------------------------------- | -------- |
| `relaxed`                   | a site still finding its look      | 5 %      |
| **`recommended`** (default) | most sites                         | 1 %      |
| `strict`                    | a system every byte of is reviewed | 0 %      |

| Row colour | Means                                          | Run    |
| ---------- | ---------------------------------------------- | ------ |
| green      | no bigger than its budget                      | passes |
| yellow     | grew within its preset, or a page not yet seen | passes |
| red        | grew past its preset                           | fails  |

## Options

Every option is checked: an unknown one, or a value of the wrong kind, stops the run and names what
it takes.

```text
css-guard: no option "slack" in "budget", only sites, file, growth, skip
```

| Option                | Does                                                                 | By default        |
| --------------------- | -------------------------------------------------------------------- | ----------------- |
| `preset`              | how much a page may grow: `relaxed`, `recommended` or `strict`       | `recommended`     |
| `warnOnly`            | says what is wrong, and never fails the run                          | `false`           |
| `styles.source`       | the design system's source folder, the only place styles are written | required          |
| `styles.components`   | where its components sit, inside `source`                            | `components`      |
| `styles.sheets`       | where its global sheets sit, inside `source`                         | `styles`          |
| `styles.sites`        | source folders of the sites built on it                              | none              |
| `styles.globalStates` | selectors, or patterns, under which a global sheet may reach a class | none              |
| `styles.statePrefix`  | classes a component only toggles, which anyone may style             | `is-`             |
| `budget.sites`        | each site's name and the folder its build writes                     | required          |
| `budget.file`         | where the recorded sizes are kept                                    | `css-budget.json` |
| `budget.growth`       | how much a page may grow, in percent, instead of the preset's        | the preset's      |
| `budget.skip`         | folder names in a build that hold no pages, such as a search index   | none              |

## Commands

| Command                       | Does                                                 |
| ----------------------------- | ---------------------------------------------------- |
| `css-guard`                   | both checks                                          |
| `css-guard styles`            | the styles only                                      |
| `css-guard budget`            | the budget only                                      |
| `css-guard budget --update`   | records every page's size as its new budget          |
| `css-guard budget --coverage` | also prints the share of its CSS each home page uses |
| `--config <file>`             | another config than `css-guard.config.{ts,mjs,js}`   |

`--coverage` scrolls each home page in Chromium: it needs `playwright-core` and its browser.

## What counts

| Rule                             | Is                                                                                                  |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| A component's styles             | its `<style is:global>`, and the `.css` files it imports by a relative path: its shared parts       |
| It renders a class               | the class is in its markup, or built there, as `tile-${size}` renders `.tile-1`                     |
| It owns a class                  | a rule styles the class alone, as `.card`; `.list .card` styles it in a context, and claims nothing |
| A global sheet may reach a class | under a `globalStates` selector: `[data-theme=dark] .card`                                          |
| A site brings no styles          | no `<style>` in its `.astro` files, `is:inline` aside, and no sheet styling the system's classes    |
| A page's CSS                     | its inlined `<style>` blocks and the local sheets it links, gzipped as a visitor downloads them     |

- Comments, keyframe steps and at-rules are not selectors; `:is()` and `:not()` arguments say where
  a rule applies, not what it styles.
- Pages are recorded by `site:/path/`, sorted, so the budget's diff shows sizes, not moves.
- A run with no built page fails: build first.

## Where it sits

|                        | css-guard | Scoped styles (hashes) | Stylelint |
| ---------------------- | --------- | ---------------------- | --------- |
| Stops two owners       | yes       | yes                    | no        |
| Stops a site restyling | yes       | partly                 | no        |
| Costs bytes            | no        | about 9 % on CSS       | no        |
| Caps a page's CSS      | yes       | no                     | no        |
| Checks a rule's syntax | no        | no                     | yes       |

It does not replace a linter: it checks who styles what, and how much ships, not how it is written.
