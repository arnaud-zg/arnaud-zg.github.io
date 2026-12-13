# 🛠️ How-to guides: migration-preflight

Short recipes, one task each. Every function they use is in the [Reference](/preview/packages/migration-preflight/v0.3/reference/); every
example they link runs in this repo's tests.

- [Read Prisma or plain SQL migrations](#read-prisma-or-plain-sql-migrations)
- [Test against Postgres](#test-against-postgres)
- [Fix a migration blocked by existing rows](#fix-a-migration-blocked-by-existing-rows)
- [Seed many rows and check each one](#seed-many-rows-and-check-each-one)
- [Find the migration that lost a row](#find-the-migration-that-lost-a-row)
- [Check a row's values, or a key not named `id`](#check-a-rows-values-or-a-key-not-named-id)
- [Check that every migration applies](#check-that-every-migration-applies)
- [Load a Postgres extension](#load-a-postgres-extension)
- [Assert foreign key integrity](#assert-foreign-key-integrity)
- [Read another migration format](#read-another-migration-format)

## Read Prisma or plain SQL migrations

Swap the source; everything after it stays the same, as
[examples/sources.ts](https://github.com/arnaud-zg/migration-preflight/blob/b83177c0f78075707ffe56f3cd77dc316d836b97/packages/migration-preflight-sqlite/examples/sources.ts) shows:

```ts
import { prismaFileSource, sqlFileSource } from "migration-preflight/sources";

const fromPrisma = prismaFileSource(join(import.meta.dirname, "prisma/migrations"));
const fromSqlFiles = sqlFileSource(join(import.meta.dirname, "migrations"));
```

| Source              | Reads                                           | Tag                         |
| ------------------- | ----------------------------------------------- | --------------------------- |
| `drizzleFileSource` | `meta/_journal.json`, then each `<tag>.sql`     | the journal's `tag`         |
| `prismaFileSource`  | `<folder>/migration.sql`, folders in name order | the folder name             |
| `sqlFileSource`     | every `<tag>.sql` in the folder, in name order  | the file name, without .sql |

Seeds are keyed by tag, so rename the keys when you switch sources: `0000_create_users` in Drizzle
is `20240101000000_create_users` in Prisma.

A plain SQL file runs as one statement. Split a file that holds more than one with Drizzle's marker,
as
[examples/sql/0001_add_users_bio.sql](https://github.com/arnaud-zg/migration-preflight/blob/b83177c0f78075707ffe56f3cd77dc316d836b97/packages/migration-preflight-sqlite/examples/sql/0001_add_users_bio.sql)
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

2. Build the chain on PGlite:

   ```ts
   import { createPgliteMigrationDatabase } from "@migration-preflight/postgres";

   const chain = new MigrationChain(createPgliteMigrationDatabase(), migrations);
   ```

Seeds, `hasRow` and `getRow` work the same. Foreign keys do not: see
[Assert foreign key integrity](#assert-foreign-key-integrity).

## Fix a migration blocked by existing rows

Seed a row before the migration. If the replay throws, existing rows block it: move the data first,
in the same migration, then run the test again.

| The migration                         | Blocked when             | Move the data first                            |
| ------------------------------------- | ------------------------ | ---------------------------------------------- |
| Add a required column with no default | any row exists           | add it nullable, backfill, then `SET NOT NULL` |
| Add a unique index                    | two rows share the value | merge or delete duplicates, then index         |
| Change a column's type                | a value can't convert    | clean the values, or convert with `USING`      |
| Add a foreign key                     | orphan rows exist        | fix or delete the orphans, then add the key    |

[examples/required-column.ts](https://github.com/arnaud-zg/migration-preflight/blob/b83177c0f78075707ffe56f3cd77dc316d836b97/packages/migration-preflight-postgres/examples/required-column.ts)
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
[examples/required-column.ts](https://github.com/arnaud-zg/migration-preflight/blob/b83177c0f78075707ffe56f3cd77dc316d836b97/packages/migration-preflight-sqlite/examples/required-column.ts)
does.

No real value to backfill yet? Don't invent one: a guess or an empty string passes `NOT NULL` and
makes the column lie. Add the column nullable and ship code that always writes it. Fill the old
rows, then set `NOT NULL` in a later migration. The test seeds a row without a value, so it fails if
you set `NOT NULL` too early.

## Seed many rows and check each one

Give each seed its table and row id, then check every one after the replay, as
[examples/seeds.ts](https://github.com/arnaud-zg/migration-preflight/blob/b83177c0f78075707ffe56f3cd77dc316d836b97/packages/migration-preflight-sqlite/examples/seeds.ts) does:

```ts
type Seed = SqlStatement & { readonly table: string; readonly id: string };

const SEEDS_BY_TAG = new Map<string, readonly Seed[]>([
  [
    "0000_create_users",
    [
      {
        table: "users",
        id: "user-1",
        sql: renderInsert("users", { id: "user-1", email: "a@b.com" }),
        params: [],
      },
    ],
  ],
  // one entry per migration tag you seed after
]);

await chain.applyAll((migration) => SEEDS_BY_TAG.get(migration.tag) ?? []);

for (const seed of [...SEEDS_BY_TAG.values()].flat()) {
  expect(await chain.hasRow(seed.table, seed.id)).toBe(true);
}
```

A seed whose tag is not in the history is never inserted, so it fails the check: a typo in a tag
cannot pass silently.

## Find the migration that lost a row

Replay one more migration at a time, each on a fresh database, and check the seeds planted so far,
as [examples/first-loss.ts](https://github.com/arnaud-zg/migration-preflight/blob/b83177c0f78075707ffe56f3cd77dc316d836b97/packages/migration-preflight-sqlite/examples/first-loss.ts) does:

```ts
for (const migration of chain.ordered()) {
  const step = new MigrationChain(createNodeSqliteMigrationDatabase(), migrations);
  await step.applyThrough(migration.idx, (applied) => SEEDS_BY_TAG.get(applied.tag) ?? []);
  // check every seed tagged with this migration or an earlier one
}
```

The first step where a seed is missing names the migration that lost it. Each step needs its own
database because `applyThrough` always starts from the first migration.

## Check a row's values, or a key not named `id`

`getRow` returns the whole row, so a test can check what a migration did to its columns:

```ts
expect(await chain.getRow("users", "u1")).toEqual({ id: "u1", email: "a@b.com", bio: null });
```

Pass the key column as the third argument when it is not `id`:

```ts
await chain.hasRow("order_line_items", "li1", "order_id");
```

## Check that every migration applies

`applyAll()` with no seeds fails when a migration cannot apply even to an empty database. One that
only existing rows block passes it: seed rows first, see
[Fix a migration blocked by existing rows](#fix-a-migration-blocked-by-existing-rows).

```ts
await expect(chain.applyAll()).resolves.toBeUndefined();
```

To run Drizzle's own migrator instead, use the `/drizzle` subpath. It needs `drizzle-orm` (and
`better-sqlite3` for SQLite), as
[examples/smoke.ts](https://github.com/arnaud-zg/migration-preflight/blob/b83177c0f78075707ffe56f3cd77dc316d836b97/packages/migration-preflight-sqlite/examples/smoke.ts) shows:

```ts
import { runDrizzleBetterSqliteMigrations } from "@migration-preflight/sqlite/drizzle";

runDrizzleBetterSqliteMigrations({ migrationsFolder: join(import.meta.dirname, "out") });
```

For Postgres, `await runDrizzlePgliteMigrations({ migrationsFolder })` from
`@migration-preflight/postgres/drizzle`. Either one catches a migration that fails, not one that
drops data: for that, seed a row.

## Load a Postgres extension

When a migration runs `CREATE EXTENSION`, create the PGlite client with that extension and pass it
in, as [examples/extensions.ts](https://github.com/arnaud-zg/migration-preflight/blob/b83177c0f78075707ffe56f3cd77dc316d836b97/packages/migration-preflight-postgres/examples/extensions.ts)
does:

```ts
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const client = new PGlite({ extensions: { pg_trgm } });
const chain = new MigrationChain(createPgliteMigrationDatabase(client), migrations);
// ...
await client.close();
```

`runDrizzlePgliteMigrations({ migrationsFolder, client })` takes the same client. Neither function
closes a client you pass.

## Assert foreign key integrity

- **SQLite**: `foreignKeyViolations()` returns the rows that break a foreign key. Assert
  `toEqual([])` after the replay.
- **Postgres**: `foreignKeyViolations()` always returns `[]`. A violation throws from the statement
  that caused it, so assert `await expect(chain.applyAll(seeds)).rejects.toThrow()` for a seed that
  should break one.

Why they differ: [Explanation](/preview/packages/migration-preflight/v0.3/explanation/#postgres-checks-foreign-keys-on-write).

## Read another migration format

Write a `MigrationSource`: a function from a folder to `Migration[]` in order.
[examples/custom-source.ts](https://github.com/arnaud-zg/migration-preflight/blob/b83177c0f78075707ffe56f3cd77dc316d836b97/packages/migration-preflight-sqlite/examples/custom-source.ts)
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