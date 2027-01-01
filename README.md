# arnaud-zg.github.io

Personal site of Arnaud Zheng: who I am, my journey, the open-source tools I publish, what I write
and what I contribute to other projects. Live at [arnaud-zg.github.io](https://arnaud-zg.github.io).

Built with [Astro](https://astro.build) as a static site. Light and dark themes, over a photo of
Shanghai from Suzhou Creek.

## Data

Everything on the page that can change is saved in `apps/portfolio/src/data/snapshots`, and a build
reads only that. Each release refreshes it, from public sources, and the release PR carries it.
GitHub is read through `gh`, which must be signed in (`gh auth login`); a build needs no sign-in:

| Section     | Source                                                        |
| ----------- | ------------------------------------------------------------- |
| Side quests | npm registry, packages I maintain, grouped with their plugins |
| Open source | GitHub, merged pull requests in repositories I do not own     |
| Writing     | Substack RSS feed                                             |

A source that cannot be reached stops the release before its PR opens. One exception: Substack
refuses GitHub's servers, so a release from GitHub Actions keeps the saved articles and refreshes
the rest. A new article shows after a release from this machine. New content alone needs a changeset
to be released.

```sh
pnpm data:refresh   # rewrites the saved data from the live sources; all of it, or nothing
```

What to fetch, and which organisations count as mine, is set in
[`portfolio.config.ts`](./apps/portfolio/portfolio.config.ts).

## Develop

```sh
nvm use        # Node 24
pnpm install
pnpm dev       # http://localhost:4321
pnpm build     # static site in apps/portfolio/dist/
```

```sh
pnpm verify    # types, lint, Markdown, format and tests
pnpm format    # fix the format; `pnpm lint:fix` for the rest
pnpm mutate    # by hand, about 5 minutes: what no test would notice (stryker.config.mjs)
```

`pnpm build` ends with `pnpm seo`: the built pages hold what search engines and shared links need.
The picture a shared link shows is the top of the home page. Draw it again when the hero changes,
after a build: `pnpm --filter portfolio social:image` (needs Chrome).

The rules come from [`@arnaud-zg/configs`](https://www.npmjs.com/package/@arnaud-zg/configs).
`pnpm install` adds its git hooks: no commit on `main`, staged files formatted, and commit messages
as `type(scope): subject`. Switching branch pulls it.

## Layout

| Folder               | Holds                                 |
| -------------------- | ------------------------------------- |
| `apps/portfolio`     | this site                             |
| `packages/design`    | the shared design                     |
| `packages/analytics` | consent, tracking plan, providers     |
| `packages/profile`   | career, tools, contributions, writing |
| `apps/docs`          | docs of other repos, built into it    |
| `templates/docs`     | an example docs site, to copy         |

## Shared design

[`packages/design`](./packages/design) holds what every site here shares; this portfolio is its
first user. [`apps/docs`](./apps/docs) builds the docs of other repositories with it, and
[`templates/docs`](./templates/docs) is an example docs site to copy. `pnpm preview:sites` runs them
all together.

## Analytics

Visitors opt in. Mocked in development, off on the preview, on in production when `POSTHOG_KEY` is
set: see [`packages/analytics`](./packages/analytics).

## Release

With [Shiplane](https://www.npmjs.com/package/shiplane), from this machine or from GitHub Actions
(`pnpm shiplane --via ci`, or Run workflow on Ship). This machine needs `gh auth login`, and
`apps/portfolio/.env` for analytics. GitHub Actions reads `POSTHOG_KEY` and `POSTHOG_REGION` from
the repository's variables.

```sh
pnpm changeset   # in your pull request: what changed
pnpm release     # on main: refreshes the data, opens and merges the release PR, ships to the preview
pnpm release promote   # ships that same version to production
```

Every week, [`weekly.yml`](./.github/workflows/weekly.yml) does the same from GitHub Actions: the
preview on Sunday, production on Wednesday. With no changeset waiting, nothing ships. Run workflow
on Weekly release starts either one now.

The preview is at [/__preview/](https://arnaud-zg.github.io/__preview/), and production ships after
it. See what would run with `pnpm shiplane --dry-run`.

## Credits

Hero photo by
[Jiawei Wen](https://www.pexels.com/photo/the-lujiazui-skyline-across-the-huangpu-river-4118772/) on
Pexels.
