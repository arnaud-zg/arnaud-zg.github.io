# 🛠️ How-to guides

Short recipes, one task each. Every function they use is in the [Reference](/preview/packages/migration-preflight/reference/); every
example they link runs in this repo's tests.

- [Read Prisma or plain SQL migrations](#read-prisma-or-plain-sql-migrations)
- [Test against Postgres](#test-against-postgres)
- [Test a fuller history](#test-a-fuller-history)
- [Read a failed preflight](#read-a-failed-preflight)
- [Fix a migration blocked by existing rows](#fix-a-migration-blocked-by-existing-rows)
- [Seed many rows](#seed-many-rows)
- [Check a row's values, or a key not named `id`](#check-a-rows-values-or-a-key-not-named-id)
- [Check that every migration applies](#check-that-every-migration-applies)
- [Load a Postgres extension](#load-a-postgres-extension)
- [Assert foreign key integrity](#assert-foreign-key-integrity)
- [Read another migration format](#read-another-migration-format)
- [Drive the replay yourself](#drive-the-replay-yourself)

## Read Prisma or plain SQL migrations

`fromFolder` tells the three layouts apart, so the test stays the same:

```ts
fromFolder("drizzle"); // meta/_journal.json, then each <tag>.sql
fromFolder("prisma"); // prisma/migrations/<tag>/migration.sql, the prisma/ folder works too
fromFolder("migrations"); // every <tag>.sql, in name order
```

| Layout    | Tag                         | Named source        |
| --------- | --------------------------- | ------------------- |
| Drizzle   | the journal's `tag`         | `drizzleFileSource` |
| Prisma    | the folder name             | `prismaFileSource`  |
| Plain SQL | the file name, without .sql | `sqlFileSource`     |

Seeds are keyed by tag, so rename the keys when you switch: `0000_create_users` in Drizzle is
`20240101000000_create_users` in Prisma. A relative path resolves from the working directory, your
package root under Vitest or Jest.

A plain SQL file runs as one statement. Split a file that holds more than one with Drizzle's marker,
as
[examples/sql/0001_add_users_bio.sql](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/packages/migration-preflight-sqlite/examples/sql/0001_add_users_bio.sql)
does:

```sql
ALTER TABLE users ADD COLUMN bio text;
--> statement-breakpoint
CREATE INDEX users_email_idx ON users (email);
```

Without it, `node:sqlite` runs only the first statement, with no error, and PGlite throws
`cannot insert multiple commands into a prepared statement`.

## Test against Postgres

1. Install the Postgres adapter instead of the SQLite one:

   ```sh
   npm install --save-dev migration-preflight @migration-preflight/postgres
   ```

2. Swap the database:

   ```ts
   import { postgres } from "@migration-preflight/postgres";

   await preflight({ database: postgres(), migrations, seeds });
   ```

Everything else works the same, but Postgres checks foreign keys differently: see
[Assert foreign key integrity](#assert-foreign-key-integrity).

## Test a fuller history

[examples/advanced.integration.test.ts](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/packages/migration-preflight-postgres/examples/advanced.integration.test.ts)
tests a five-migration blog history on Postgres: users, profiles keyed by `user_id`, posts that
reference users, a `name` column backfilled from profiles, and a unique index on `lower(email)`.

Describe production once, then let each test change only what it is about:

```ts
const production = {
  "0000_create_users": { users: [{ id: "u1", email: "ada@b.com" } /* … */] },
  "0001_create_profiles": { profiles: [{ user_id: "u1", display_name: "Ada Lovelace" } /* … */] },
  "0002_create_posts": { posts: [{ id: 1, author_id: "u1", title: "Notes" } /* … */] },
} satisfies Seeds;

const replay = (seeds: Seeds) =>
  preflight({ database: postgres(), migrations, seeds, keys: { profiles: "user_id" } });

it("is blocked by two emails that differ only in case, at the unique index", async () => {
  const sameEmail = { ...production, "0000_create_users": { users: [/* ada@b.com, ADA@b.com */] } };

  await expect(replay(sameEmail)).rejects.toThrow(/0004_add_users_email_unique failed/);
});
```

## Read a failed preflight

Every failure names the migration at fault, so a long history points at the file to fix:

| You see                                                                      | It means                                                |
| ---------------------------------------------------------------------------- | ------------------------------------------------------- |
| `0003_add_users_name failed on statement 3 of 3: …`                          | the database refused that statement, with rows in place |
| `users#u1, seeded after 0000_create_users, is gone after 0004_rebuild_users` | that migration deleted the row                          |
| `table "posts" can't be read after the last migration (…)`                   | the table was dropped, or renamed and never seeded      |
| `foreign key violations after the last migration: …`                         | a reference points nowhere (SQLite)                     |
| `seed tag "0000_create_user" matches no migration. Did you mean …?`          | a typo in a seed tag, caught before anything runs       |

A refused statement throws a `MigrationFailedError`, with the driver's error as `cause`; the others
throw a `PreflightError`. A table renamed partway is fine: its rows are checked again once it reads
under its seeded name, and lost only if it never does.

## Fix a migration blocked by existing rows

Seed a row before the migration. If `preflight` throws `… failed on statement n of m`, existing rows
block that statement: move the data first, in the same migration, then run the test again.

| The migration                         | Blocked when             | Move the data first                            |
| ------------------------------------- | ------------------------ | ---------------------------------------------- |
| Add a required column with no default | any row exists           | add it nullable, backfill, then `SET NOT NULL` |
| Add a unique index                    | two rows share the value | merge or delete duplicates, then index         |
| Change a column's type                | a value can't convert    | clean the values, or convert with `USING`      |
| Add a foreign key                     | orphan rows exist        | fix or delete the orphans, then add the key    |

[examples/required-column.ts](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/packages/migration-preflight-postgres/examples/required-column.ts)
tests the first row both ways: the plain `ADD COLUMN "name" text NOT NULL` fails with
`column "name" of relation "users" contains null values`, and this version passes, with the existing
user's `name` read from their profile:

```sql
ALTER TABLE "users" ADD COLUMN "name" text;
--> statement-breakpoint
UPDATE "users" SET "name" = "profiles"."display_name"
  FROM "profiles" WHERE "profiles"."user_id" = "users"."id";
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "name" SET NOT NULL;
```

SQLite cannot add a `NOT NULL` column without a default, so its migrations rebuild the table: fill
the column while copying the rows, as the SQLite
[examples/required-column.ts](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/packages/migration-preflight-sqlite/examples/required-column.ts)
does.

No real value to backfill yet? **Don't invent one**: a guess or an empty string passes `NOT NULL`
and makes the column lie. Ship it in two migrations instead:

1. Add the column nullable, and ship code that always writes it.
2. Fill the old rows, then set `NOT NULL` in a later migration.

The test seeds a row without a value, so it fails if you set `NOT NULL` too early.

## Seed many rows

Seeds are plain objects: the tag of the migration they follow, then each table's rows. A column left
`undefined` takes its default.

```ts
const seeds = {
  "0000_create_users": {
    users: [
      { id: "u1", email: "a@b.com" },
      { id: "u2", email: "c@d.com" },
    ],
  },
  "0002_create_posts": { posts: [{ id: 1, author_id: "u1" }] },
} satisfies Seeds;
```

`preflight` checks every one of them after every later migration; there is nothing to loop over.

## Check a row's values, or a key not named `id`

`preflight` resolves with the database, so a test can check what a migration did to its columns:

```ts
const run = await preflight({ database: sqlite(), migrations, seeds });

expect(await run.getRow("users", "u1")).toEqual({ id: "u1", email: "a@b.com", bio: null });
```

Name the key column of any table whose key is not `id`. Seeds, checks and `getRow` all use it:

```ts
await preflight({ database, migrations, seeds, keys: { profiles: "user_id" } });
```

For anything else, `run.query(sql, params)` runs any query, with `?` placeholders on SQLite and `$1`
on Postgres.

## Check that every migration applies

`preflight` with no seeds fails when a migration cannot apply even to an empty database. One that
only existing rows block passes it: seed rows, see
[Fix a migration blocked by existing rows](#fix-a-migration-blocked-by-existing-rows).

```ts
await preflight({ database: sqlite(), migrations: fromFolder("drizzle") });
```

To run Drizzle's own migrator instead, use the `/drizzle` subpath. It needs `drizzle-orm` (and
`better-sqlite3` for SQLite), as
[examples/smoke.ts](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/packages/migration-preflight-sqlite/examples/smoke.ts) shows:

```ts
import { runDrizzleBetterSqliteMigrations } from "@migration-preflight/sqlite/drizzle";

runDrizzleBetterSqliteMigrations({ migrationsFolder: join(import.meta.dirname, "out") });
```

For Postgres, `await runDrizzlePgliteMigrations({ migrationsFolder })` from
`@migration-preflight/postgres/drizzle`. Either one catches a migration that fails, not one that
drops data: for that, use `preflight` with seeds.

## Load a Postgres extension

When a migration runs `CREATE EXTENSION`, create the PGlite client with that extension and pass it
in, as [examples/extensions.ts](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/packages/migration-preflight-postgres/examples/extensions.ts)
does:

```ts
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const client = new PGlite({ extensions: { pg_trgm } });
await preflight({ database: postgres(client), migrations, seeds });
await client.close();
```

`runDrizzlePgliteMigrations({ migrationsFolder, client })` takes the same client. Neither function
closes a client you pass.

## Assert foreign key integrity

- **SQLite**: `preflight` runs `PRAGMA foreign_key_check` after the last migration and throws on any
  violation, naming the table and the missing parent. Nothing to assert.
- **Postgres**: a violation throws from the statement that caused it, with the migration named.

Why they differ: [Explanation](/preview/packages/migration-preflight/explanation/#postgres-checks-foreign-keys-on-write).

## Read another migration format

Write a `MigrationSource`: a function from a folder to `Migration[]` in order, and pass what it
returns as `migrations`.
[examples/custom-source.ts](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/packages/migration-preflight-sqlite/examples/custom-source.ts)
reads the `up` half of a folder of `<tag>.up.sql` and `<tag>.down.sql` files:

```ts
import type { MigrationSource } from "migration-preflight/sources";

export const upSqlFileSource: MigrationSource = (migrationsDir) =>
  readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".up.sql"))
    .sort()
    .map((file, idx) => ({
      idx,
      tag: file.slice(0, -".up.sql".length),
      sql: readFileSync(join(migrationsDir, file), "utf8"),
    }));
```

## Drive the replay yourself

`preflight` is built on `MigrationChain`, still exported for a replay `preflight` does not cover: to
stop partway with `applyThrough(idx, seedsAfter)`, or to run checks between migrations.
[examples/preflight.ts](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/packages/migration-preflight-sqlite/examples/preflight.ts) shows it;
its signatures are in the [Reference](/preview/packages/migration-preflight/reference/#migrationchain).