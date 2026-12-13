# 💡 Explanation

Find the migration that breaks on real data while your tests run, not in production, the way a fire
drill finds the blocked exit before the fire. Every migration runs with rows already in place,
because a migration can pass on an empty database and still fail on a full one. The core knows no
database: you install the adapter for the one you test, Postgres or SQLite, and each one behaves
like that database does in production.

How the repo is built and released: [Contributing explanation](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/docs/contributing/explanation.md).

## A migration can pass on an empty database and break on real data

An empty database has nothing in it to block a migration or to corrupt. A required column added with
no default fails only once rows exist; a table dropped and recreated applies without an error and
leaves the rows behind. Only rows that exist before the migration show either: plant them, migrate,
then check them. The [Tutorial](/preview/packages/migration-preflight/tutorial/#5-break-the-second-migration) ends on the second case.

<p align="center">
  <img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/4a7a752e29a9754433026502302fbf3565ceee7f/assets/how-it-works.svg" width="720" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still right, and repeat for every migration. A migration blocked by the rows, or one that corrupts them, is caught in CI." />
</p>

Seeds go in right after the migration they are tagged with, so every row meets only the migrations
that come after it, as it would in production. Checking after the full replay says whether the data
came through intact; replaying one more migration at a time, each on a fresh database, says which
migration broke it. `applyThrough` always starts from the first migration, which is why each step
needs its own database.

## The core knows no database, so you install only the one you test

- **The core has zero runtime dependencies.** It only knows the `MigrationSource`,
  `MigrationDatabase`, and `SqlDialect` ports, nothing about Drizzle, SQLite, or Postgres. Testing
  only SQLite never pulls in `@electric-sql/pglite` just because the core exists.
- **Each adapter is its own package** because their runtime footprints differ: the SQLite adapter is
  zero-dependency (`node:sqlite` is a Node builtin), the Postgres adapter always needs PGlite.
- **Within each adapter, the raw driver and the Drizzle-native runner are separate entry points**
  (`.` vs `./drizzle`) for the same reason at a smaller scale: the raw adapter never requires
  installing `drizzle-orm`, only `./drizzle` does.

## Reading a migration folder is too small to need a plugin

None of the three need real parsing. `drizzleFileSource` reads a `_journal.json` that maps each
migration's `idx`/`tag`, separate from the `.sql` files it points at; `prismaFileSource`'s
`prisma/migrations/<timestamp>_<name>/migration.sql` folders and `sqlFileSource`'s flat folder of
`<tag>.sql` files both already sort into the right order as plain strings, no journal needed. Each
is a `readdirSync` and a `readFileSync`, trivial enough that shipping all three costs the core
package nothing (no new runtime dependency), and saves every consumer from hand-rolling the same
handful of lines. Anything else (Knex, TypeORM, a custom format) still needs one, see
[How-to § Read another migration format](/preview/packages/migration-preflight/how-to/#read-another-migration-format).

## One chain drives a sync and an async driver

`node:sqlite` is synchronous; PGlite is async-only. `MigrationChain` drives both without an
adapter-specific branch: every port method returns `T | Promise<T>`, and the chain always `await`s,
a no-op on a value that was never a Promise.

## Postgres checks foreign keys on write

SQLite offers a genuine deferred check (`PRAGMA foreign_key_check`), so its `foreignKeyViolations()`
returns real rows. Postgres enforces foreign keys immediately, at write time, with no equivalent
deferred-check query to run afterward: a violation always surfaces as a thrown error from whichever
`run()`/`transaction()` call caused it. Rather than throw on a method the port promises, the
Postgres adapter returns `[]`, integrity holds by construction once a transaction commits. Your test
still catches the violation, just as a thrown error instead of a non-empty array.

## The SQLite adapter runs like a device's SQLite

`sqlite` enables `enableForeignKeyConstraints` and `enableDoubleQuotedStringLiterals`. These match
how a mobile app's on-device SQLite driver (e.g. Expo's `expo-sqlite`) commonly runs, so a migration
that passes this test behaves the same way once it reaches a device.

## Each PGlite instance costs hundreds of megabytes

Each `@electric-sql/pglite` instance is a full WASM-compiled Postgres, roughly 700MB+ peak RSS on
its own. The Postgres adapter's own test suite shares one instance across all its tests
(`isolate: false`, `fileParallelism: false` in its `vitest.config.ts`) to pay that cost once, but a
consuming project that boots several PGlite instances across parallel test files can still see high
memory use, particularly in CI with limited memory per runner.

## Compared to other tools

Seeding rows partway through a migration history, then checking every migration still applies and
the rows stay right, is a known pattern outside JavaScript. migration-preflight brings it to
TypeScript and reads more than one migration tool.

| Tool                                                                                                   | Language | Reads                          | Runs in              | Needs Docker |
| ------------------------------------------------------------------------------------------------------ | -------- | ------------------------------ | -------------------- | ------------ |
| migration-preflight                                                                                    | TS       | Drizzle, Prisma, SQL, your own | Vitest, Jest         | No           |
| [Atlas `migrate test`](https://atlasgo.io/testing/migrate)                                             | Any      | Atlas migrations               | Atlas CLI, HCL files | No           |
| [django-test-migrations](https://pypi.org/project/django-test-migrations)                              | Python   | Django                         | pytest, unittest     | No           |
| [trymigrate](https://dev.to/bekoenig/tdd-for-database-migrations-stop-guessing-if-your-sql-works-2hpj) | Java     | Flyway                         | JUnit 5              | Yes          |
| [monarch_migrate](https://github.com/lunohodov/monarch)                                                | Ruby     | Rails data migrations          | RSpec, TestUnit      | No           |

- **In JavaScript, nothing else does this.** Prisma runs its seed after every migration, so it
  cannot seed partway through the history
  ([discussion](https://github.com/prisma/prisma/discussions/21509)). Drizzle Kit, umzug and dbmate
  apply migrations; none runs them against seeded rows.
- **Other tools go further on some axes.** Atlas and django-test-migrations also cover migration
  order, Atlas lints the SQL, and trymigrate tests your real Postgres version through
  Testcontainers. migration-preflight runs on PGlite and `node:sqlite`, which start in-process but
  are not your production server, and has no MySQL adapter.
- **A linter is a complement, not a replacement.** [Squawk](https://github.com/sbdchd/squawk) and
  Atlas lint read the SQL and flag risky statements; migration-preflight runs it on rows and checks
  what is left.