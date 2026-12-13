# 🐘 @migration-preflight/postgres

<p align="center">
  <img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/assets/icon.png" width="128" height="128" alt="migration-preflight logo" />
</p>

<div align="center">
  <b>Test Postgres migrations against real data, no Docker, no external server.</b>
</div>

---

<div align="center">

<!-- Badges -->

<a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
<a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white" alt="TypeScript"></a>
<a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white" alt="Node >=22"></a>
<img src="https://img.shields.io/badge/PGlite-no%20Docker-336791" alt="Backed by PGlite, no Docker needed">
<br/>
<a href="https://www.npmjs.com/package/@migration-preflight/postgres"><img src="https://img.shields.io/npm/v/@migration-preflight/postgres.svg" alt="npm version"></a>
<a href="https://npm-stat.com/charts.html?package=%40migration-preflight%2Fpostgres"><img src="https://img.shields.io/npm/dm/@migration-preflight/postgres.svg" alt="npm downloads"></a>

</div>

---

The Postgres driver for
[`migration-preflight`](/preview/packages/migration-preflight/v0.3/).
A migration that silently drops or corrupts data usually only fails once it meets real data, and by
then it already ran. This package is what lets that test run against Postgres.

Backed by [PGlite](https://pglite.dev), an in-memory WASM Postgres. No Docker, no external server,
no network. It boots in milliseconds.

<p align="center">
  <img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/assets/how-it-works.png" width="800" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still right, and repeat for every migration. A migration blocked by the rows, or one that corrupts them, is caught in CI." />
</p>

## Install

```sh
pnpm add -D migration-preflight @migration-preflight/postgres
```

## Two entry points

So a consumer of the raw driver never has to install `drizzle-orm`:

| Import                                  | Use it for                                              |
| --------------------------------------- | ------------------------------------------------------- |
| `@migration-preflight/postgres`         | Seed-between-migrations tests, the one that matters     |
| `@migration-preflight/postgres/drizzle` | Quick "does the whole history apply cleanly" smoke test |

```ts
// Seed-between-migrations test
import { createPgliteMigrationDatabase } from "@migration-preflight/postgres";
// Quick smoke test
import { runDrizzlePgliteMigrations } from "@migration-preflight/postgres/drizzle";
```

## Usage

Works with any bundled migration source, Drizzle, Prisma, or plain SQL files:

```ts
import { join } from "node:path";
import { createPgliteMigrationDatabase } from "@migration-preflight/postgres";
import { MigrationChain } from "migration-preflight";
import { drizzleFileSource, prismaFileSource, sqlFileSource } from "migration-preflight/sources";

const migrations = drizzleFileSource(join(import.meta.dirname, "out"));
// or: prismaFileSource(join(import.meta.dirname, "../prisma/migrations"))
// or: sqlFileSource(join(import.meta.dirname, "migrations"))

const chain = new MigrationChain(createPgliteMigrationDatabase(), migrations);

await chain.applyAll();
```

See
[How-to § Pick a migration source](/preview/packages/migration-preflight/v0.3/how-to/#read-prisma-or-plain-sql-migrations)
for what each folder layout looks like.

## Foreign keys behave differently here than in SQLite

`foreignKeyViolations()` always returns `[]` on Postgres; a violation surfaces as a thrown error
from the `run`/`transaction` call that caused it instead. See
[Explanation](/preview/packages/migration-preflight/v0.3/explanation/#postgres-checks-foreign-keys-on-write)
for why, and
[How-to § Assert on foreign key integrity](/preview/packages/migration-preflight/v0.3/how-to/#assert-foreign-key-integrity)
for how to test it.

## Postgres extensions (e.g. `pg_trgm`)

If a migration runs `CREATE EXTENSION ...`, PGlite needs that extension loaded up front, by building
the client yourself and passing it in. See
[How-to § Load Postgres extensions](/preview/packages/migration-preflight/v0.3/how-to/#load-a-postgres-extension)
for the recipe.

## Known issue: high memory use in tests

Each PGlite instance is a full WASM-compiled Postgres, roughly 700MB+ peak RSS on its own. See
[Explanation](/preview/packages/migration-preflight/v0.3/explanation/#each-pglite-instance-costs-hundreds-of-megabytes)
for why, and how this package's own test suite works around it.

## 📦 Packages

| Package                                                                                                                                   | What it's for                 |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| [`migration-preflight`](/preview/packages/migration-preflight/v0.3/)                | Core: replay engine, ports    |
| [`@migration-preflight/sqlite`](/preview/packages/migration-preflight/v0.3/plugins/sqlite/) | SQLite driver (`node:sqlite`) |
| `@migration-preflight/postgres`                                                                                                           | Postgres driver (PGlite)      |

_`@migration-preflight/postgres` isn't linked above: that's this package._

## 📚 Documentation

- 🚀
  **[Tutorial](/preview/packages/migration-preflight/v0.3/tutorial/)**:
  seed a row, run a migration, prove it survives.
- 🛠️
  **[How-to guides](/preview/packages/migration-preflight/v0.3/how-to/)**:
  task recipes.
- 📖
  **[Reference](/preview/packages/migration-preflight/v0.3/reference/)**:
  every export and signature.
- 💡
  **[Explanation](/preview/packages/migration-preflight/v0.3/explanation/)**:
  design rationale.

## Contributing

```bash
pnpm --filter @migration-preflight/postgres test        # run the test suite
pnpm --filter @migration-preflight/postgres typecheck      # type-check
pnpm --filter @migration-preflight/postgres lint           # eslint
```

## License

MIT