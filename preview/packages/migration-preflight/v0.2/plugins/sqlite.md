# 🪶 @migration-preflight/sqlite

<p align="center">
  <img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/assets/icon.png" width="128" height="128" alt="migration-preflight logo" />
</p>

<div align="center">
  <b>Test SQLite migrations against real data, zero runtime dependencies.</b>
</div>

---

<div align="center">

<!-- Badges -->

<a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
<a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white" alt="TypeScript"></a>
<a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white" alt="Node >=22"></a>
<img src="https://img.shields.io/badge/deps-zero%20runtime-brightgreen" alt="Zero runtime deps">
<br/>
<a href="https://www.npmjs.com/package/@migration-preflight/sqlite"><img src="https://img.shields.io/npm/v/@migration-preflight/sqlite.svg" alt="npm version"></a>
<a href="https://npm-stat.com/charts.html?package=%40migration-preflight%2Fsqlite"><img src="https://img.shields.io/npm/dm/@migration-preflight/sqlite.svg" alt="npm downloads"></a>

</div>

---

The SQLite driver for
[`migration-preflight`](/preview/packages/migration-preflight/v0.2/).
A migration that is blocked by existing rows, or corrupts them, usually only fails once it meets
real data, and by then it already ran. This package is what lets that test run against SQLite.

Zero runtime dependencies: `node:sqlite` is a Node builtin, so testing your SQLite migrations never
requires installing or configuring anything else.

<p align="center">
  <img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/assets/how-it-works.png" width="800" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still right, and repeat for every migration. A migration blocked by the rows, or one that corrupts them, is caught in CI." />
</p>

## Install

```sh
pnpm add -D migration-preflight @migration-preflight/sqlite
```

## Two entry points

So a consumer of the raw driver never has to install `drizzle-orm` / `better-sqlite3`:

| Import                                | Use it for                                              |
| ------------------------------------- | ------------------------------------------------------- |
| `@migration-preflight/sqlite`         | Seed-between-migrations tests, the one that matters     |
| `@migration-preflight/sqlite/drizzle` | Quick "does the whole history apply cleanly" smoke test |

```ts
// Seed-between-migrations test
import { createNodeSqliteMigrationDatabase } from "@migration-preflight/sqlite";
// Quick smoke test
import { runDrizzleBetterSqliteMigrations } from "@migration-preflight/sqlite/drizzle";
```

## Usage

Works with any bundled migration source, Drizzle, Prisma, or plain SQL files:

```ts
import { join } from "node:path";
import { createNodeSqliteMigrationDatabase } from "@migration-preflight/sqlite";
import { MigrationChain } from "migration-preflight";
import { drizzleFileSource, prismaFileSource, sqlFileSource } from "migration-preflight/sources";

const migrations = drizzleFileSource(join(import.meta.dirname, "out"));
// or: prismaFileSource(join(import.meta.dirname, "../prisma/migrations"))
// or: sqlFileSource(join(import.meta.dirname, "migrations"))

const chain = new MigrationChain(createNodeSqliteMigrationDatabase(), migrations);

await chain.applyAll();
```

No emulator, no device, no Docker, this runs in plain Node, as fast as any other test. See
[How-to § Pick a migration source](/preview/packages/migration-preflight/v0.2/how-to/#read-prisma-or-plain-sql-migrations)
for what each folder layout looks like.

## 📦 Packages

| Package                                                                                                                                       | What it's for                 |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| [`migration-preflight`](/preview/packages/migration-preflight/v0.2/)                    | Core: replay engine, ports    |
| `@migration-preflight/sqlite`                                                                                                                 | SQLite driver (`node:sqlite`) |
| [`@migration-preflight/postgres`](/preview/packages/migration-preflight/v0.2/plugins/postgres/) | Postgres driver (PGlite)      |

_`@migration-preflight/sqlite` isn't linked above: that's this package._

## 📚 Documentation

- 🚀
  **[Tutorial](/preview/packages/migration-preflight/v0.2/tutorial/)**:
  seed a row, run a migration, prove it survives.
- 🛠️
  **[How-to guides](/preview/packages/migration-preflight/v0.2/how-to/)**:
  task recipes.
- 📖
  **[Reference](/preview/packages/migration-preflight/v0.2/reference/)**:
  every export and signature.
- 💡
  **[Explanation](/preview/packages/migration-preflight/v0.2/explanation/)**:
  design rationale.

## Contributing

```bash
pnpm --filter @migration-preflight/sqlite test        # run the test suite
pnpm --filter @migration-preflight/sqlite typecheck   # type-check
pnpm --filter @migration-preflight/sqlite lint        # eslint
```

## License

MIT