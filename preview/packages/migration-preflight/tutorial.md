# 🚀 Tutorial

**Prove a row survives your migrations.**

New here? Do this once, in order: 5 steps, about 10 minutes.

You will:

1. replay a two-migration Drizzle history on SQLite, with a row seeded after the first one;
2. see the test pass, because the second migration keeps the row;
3. break the second migration and see the same test catch the lost row.

## Before you start

- Node 22.13 or later, where `node:sqlite` needs no flag: `node --version`.
- An empty folder with a `package.json` that has `"type": "module"`.

## 1. Install the packages

```sh
npm install --save-dev migration-preflight @migration-preflight/sqlite vitest
```

## 2. Add the migrations

Copy the `examples/drizzle` folder, which starts with
[examples/drizzle/0000_create_users.sql](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/packages/migration-preflight-sqlite/examples/drizzle/0000_create_users.sql),
into your folder as `out/`. It is what `drizzle-kit generate` writes:

```
out/
├── meta/_journal.json
├── 0000_create_users.sql   CREATE TABLE users (id text PRIMARY KEY, email text NOT NULL);
└── 0001_add_users_bio.sql  ALTER TABLE users ADD COLUMN bio text;
```

## 3. Write the test

Save this as `preflight.test.ts`. It is the first test of
[examples/migrations.integration.test.ts](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/packages/migration-preflight-sqlite/examples/migrations.integration.test.ts),
which this repo's tests run.

```ts
import { sqlite } from "@migration-preflight/sqlite";
import { preflight } from "migration-preflight";
import { fromFolder } from "migration-preflight/sources";
import { expect, it } from "vitest";

it("keeps an existing user through every later migration", async () => {
  const run = await preflight({
    database: sqlite(),
    migrations: fromFolder("out"),
    seeds: { "0000_create_users": { users: [{ id: "u1", email: "a@b.com" }] } },
  });

  expect(await run.getRow("users", "u1")).toEqual({ id: "u1", email: "a@b.com", bio: null });
});
```

`preflight` runs every migration in order, inserts `u1` right after `0000_create_users`, and checks
after each later migration that `u1` is still there. `getRow` then reads it back, `bio` included.

## 4. Run it

```sh
npx vitest run
```

You should see:

```
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

Adding the `bio` column kept `u1`.

## 5. Break the second migration

Replace `out/0001_add_users_bio.sql` with a migration that rebuilds the table, as
[examples/drizzle-drops-users](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/packages/migration-preflight-sqlite/examples/drizzle-drops-users/0001_rebuild_users.sql)
does:

```sql
DROP TABLE users;
--> statement-breakpoint
CREATE TABLE users (id text PRIMARY KEY, email text NOT NULL, bio text);
```

Run `npx vitest run` again. You should see:

```
 FAIL  preflight.test.ts > keeps an existing user through every later migration
PreflightError: users#u1, seeded after 0000_create_users, is gone after 0001_add_users_bio
```

The migration applied without an error, and the row is gone. The test names the row and the
migration that lost it. An empty database would never show it.

## Next

- Read a Prisma or plain SQL folder instead:
  [How-to](/preview/packages/migration-preflight/how-to/#read-prisma-or-plain-sql-migrations).
- Test against Postgres: [How-to](/preview/packages/migration-preflight/how-to/#test-against-postgres).
- Seed many rows: [How-to](/preview/packages/migration-preflight/how-to/#seed-many-rows).
- Fix a migration that existing rows block:
  [How-to](/preview/packages/migration-preflight/how-to/#fix-a-migration-blocked-by-existing-rows).
- Test a fuller history, with related tables and a backfill:
  [How-to](/preview/packages/migration-preflight/how-to/#test-a-fuller-history).