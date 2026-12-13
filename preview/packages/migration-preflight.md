# 🚀 migration-preflight

<p align="center">
  <img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/assets/icon.png" width="128" height="128" alt="migration-preflight logo" />
</p>

<div align="center">
  <b>Find migrations that break on real data when your tests run, not in production: every migration runs with data in place.</b>
</div>

---

<div align="center">

<!-- Badges -->

<a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
<a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white" alt="TypeScript"></a>
<a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white" alt="Node >=22"></a>
<img src="https://img.shields.io/badge/core-zero%20deps-brightgreen" alt="Zero runtime deps"> <br/>
<a href="https://www.npmjs.com/package/migration-preflight"><img src="https://img.shields.io/npm/v/migration-preflight.svg" alt="npm version"></a>
<a href="https://npm-stat.com/charts.html?package=migration-preflight"><img src="https://img.shields.io/npm/dm/migration-preflight.svg" alt="npm downloads"></a>

</div>

---

<p align="center">
  <img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/assets/how-it-works.png" width="800" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still right, and repeat for every migration. A migration blocked by the rows, or one that corrupts them, is caught in CI." />
</p>

## What it catches: migrations that break on real data

A required column with no default applies to an empty table, then is blocked in production by the
users already there:

```sql
ALTER TABLE "users" ADD COLUMN "name" text NOT NULL;
```

Seed one user before it, and your test fails first, locally or in CI:

```
error: column "name" of relation "users" contains null values
```

The fix is to move the data first: add the column nullable, backfill it from real data, then make it
required.
[examples/required-column.ts](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-postgres/examples/required-column.ts)
tests both versions.

```sql
ALTER TABLE "users" ADD COLUMN "name" text;
--> statement-breakpoint
UPDATE "users" SET "name" = "profiles"."display_name"
  FROM "profiles" WHERE "profiles"."user_id" = "users"."id";
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "name" SET NOT NULL;
```

The same test also catches:

| Break                                                                      | Caught by                |
| -------------------------------------------------------------------------- | ------------------------ |
| Rows block the migration: a unique index, a type change, a new foreign key | the replay throws        |
| A row is gone                                                              | `hasRow`                 |
| A row has wrong values                                                     | `getRow`                 |
| A reference points nowhere                                                 | `foreignKeyViolations()` |

Each blocked case, with its fix:
[How-to](/preview/packages/migration-preflight/how-to/#fix-a-migration-blocked-by-existing-rows).

## Is it for you?

- **Use it if** you write TypeScript and run Drizzle, Prisma or plain SQL migrations on SQLite or
  Postgres. Tests run in Vitest or Jest, with no Docker.
- **Pick something else if** you need MySQL, rollback tests, or your exact production Postgres
  version: see
  [Explanation § Compared to other tools](/preview/packages/migration-preflight/explanation/#compared-to-other-tools).

## Quick start

```sh
pnpm add -D migration-preflight @migration-preflight/sqlite
```

```ts
import { sqlite } from "@migration-preflight/sqlite"; // or postgres() from -postgres
import { preflight } from "migration-preflight";
import { fromFolder } from "migration-preflight/sources";
import { expect, it } from "vitest";

it("existing users survive every migration", async () => {
  const run = await preflight({
    database: sqlite(),
    migrations: fromFolder("drizzle"), // Drizzle, Prisma or plain SQL, detected
    seeds: { "0000_create_users": { users: [{ id: "u1", email: "a@b.com" }] } },
  });

  expect(await run.getRow("users", "u1")).toMatchObject({ email: "a@b.com" });
});
```

Each seeded row is checked after every later migration, and a failure names the migration at fault.
Copy a real one:
[a first test on SQLite](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-sqlite/examples/migrations.integration.test.ts)
or
[a fuller history on Postgres](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-postgres/examples/advanced.integration.test.ts).

Step by step:
[Tutorial](/preview/packages/migration-preflight/tutorial/),
10 minutes.

## 📦 Packages

This package is the dialect-agnostic core: the replay engine and the ports it runs against. No
database driver, no ORM dependency.

| Package                                                                                                                                       | What it's for                 |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `migration-preflight`                                                                                                                         | Core: replay engine, ports    |
| [`@migration-preflight/sqlite`](/preview/packages/migration-preflight/plugins/sqlite/)     | SQLite driver (`node:sqlite`) |
| [`@migration-preflight/postgres`](/preview/packages/migration-preflight/plugins/postgres/) | Postgres driver (PGlite)      |

_`migration-preflight` isn't linked above: that's this package._

## 📚 Documentation

| If you want to…                  | Read                                                                                                                 |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| learn by doing, from scratch     | 🚀 [Tutorial](/preview/packages/migration-preflight/tutorial/)       |
| get a specific task done         | 🛠️ [How-to guides](/preview/packages/migration-preflight/how-to/)    |
| look up a command, field or rule | 📖 [Reference](/preview/packages/migration-preflight/reference/)     |
| understand why it works this way | 💡 [Explanation](/preview/packages/migration-preflight/explanation/) |

[Contributing](https://github.com/arnaud-zg/migration-preflight/blob/main/CONTRIBUTING.md)

## License

MIT