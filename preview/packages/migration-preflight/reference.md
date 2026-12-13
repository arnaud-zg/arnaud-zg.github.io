# 📖 Reference

Every export of the three packages, with its signature. Source: each package's `src/index.ts`,
`src/sources.ts` and `src/drizzle.ts`; the examples that call them are in
[examples/](https://github.com/arnaud-zg/migration-preflight/blob/4a7a752e29a9754433026502302fbf3565ceee7f/packages/migration-preflight-sqlite/examples/preflight.ts).

## Packages and exports

| Package                         | Subpath     | Resolves to       | Needs                                     |
| ------------------------------- | ----------- | ----------------- | ----------------------------------------- |
| `migration-preflight`           | `.`         | `dist/index.js`   | nothing (zero runtime deps)               |
| `migration-preflight`           | `./sources` | `dist/sources.js` | `node:fs` / `node:path` only              |
| `@migration-preflight/sqlite`   | `.`         | `dist/index.js`   | nothing (`node:sqlite` is a Node builtin) |
| `@migration-preflight/sqlite`   | `./drizzle` | `dist/drizzle.js` | `drizzle-orm`, `better-sqlite3`           |
| `@migration-preflight/postgres` | `.`         | `dist/index.js`   | `@electric-sql/pglite`                    |
| `@migration-preflight/postgres` | `./drizzle` | `dist/drizzle.js` | `@electric-sql/pglite`, `drizzle-orm`     |

`drizzle-orm` and `better-sqlite3` are optional peer deps on the adapters, install at whatever
version your project already uses. Only the `./drizzle` subpath needs them.

## `migration-preflight` API

### `preflight`

```ts
function preflight(options: PreflightOptions): Promise<PreflightRun>;

interface PreflightOptions {
  database: MigrationDatabase; // sqlite() or postgres()
  migrations: readonly Migration[]; // fromFolder(dir)
  seeds?: Seeds; // { [tag]: { [table]: SeedRow[] } }
  keys?: Readonly<Record<string, string>>; // { [table]: keyColumn }, default "id"
}

interface PreflightRun {
  getRow(table: string, key: SqlValue): Promise<SqlRow | undefined>;
  hasRow(table: string, key: SqlValue): Promise<boolean>;
  query(sql: string, params?: readonly SqlValue[]): Promise<SqlRow[]>;
}
```

In order, `preflight`:

1. checks every seed tag names a migration (suggesting the closest one) and every seed row carries
   its key, before running anything;
2. runs every migration in one transaction, inserting each tag's seeds right after it;
3. after each migration, checks every seeded row whose table still reads is still there;
4. after the last one, checks every seeded table still reads, then foreign key integrity.

| Type         | Shape                                                                    |
| ------------ | ------------------------------------------------------------------------ |
| `SeedRow`    | `Readonly<Record<string, SqlValue \| undefined>>`, `undefined` = default |
| `SeedTables` | `Readonly<Record<string, readonly SeedRow[]>>`, by table                 |
| `Seeds`      | `Readonly<Record<string, SeedTables>>`, by migration tag                 |

Identifiers are double-quoted and values bound as parameters, so a reserved word (Postgres's `user`)
works as a table name.

### Errors

| Class                  | Thrown when                                                       | Carries                                                |
| ---------------------- | ----------------------------------------------------------------- | ------------------------------------------------------ |
| `MigrationFailedError` | the database refuses a migration statement                        | `migration`, `statement`, `statements`, `sql`, `cause` |
| `PreflightError`       | a seed is lost, unknown, keyless or refused; a foreign key breaks | `message`, and `cause` for a refused seed              |

`MigrationChain` throws `MigrationFailedError` too. Every message is listed in
[How-to § Read a failed preflight](/preview/packages/migration-preflight/how-to/#read-a-failed-preflight).

### `MigrationChain`

```ts
class MigrationChain {
  constructor(database: MigrationDatabase, migrations: readonly Migration[]);

  ordered(): readonly Migration[];

  applyThrough(
    maxIdx: number,
    seedsAfter: (migration: Migration) => readonly SqlStatement[],
  ): Promise<void>;

  applyAll(seedsAfter?: (migration: Migration) => readonly SqlStatement[]): Promise<void>;

  hasRow(table: string, id: string, idColumn?: string): Promise<boolean>;
  getRow(table: string, id: string, idColumn?: string): Promise<SqlRow | undefined>;
  foreignKeyViolations(): Promise<SqlRow[]>;
}
```

- `applyThrough(maxIdx, seedsAfter)`: runs every migration whose `idx <= maxIdx`, in order, inside
  one transaction; after each migration's statements, runs whatever `seedsAfter(migration)` returns.
- `applyAll(seedsAfter?)`: `applyThrough` against the whole history, without computing `maxIdx`
  yourself; `seedsAfter` defaults to seeding nothing. A no-op on an empty history, rather than
  throwing.
- `hasRow` / `getRow`: query by `idColumn` (defaults to `"id"`); the table and column names are
  double-quoted, with any `"` in them doubled, so a reserved word (Postgres's `user`) still
  resolves.
- `foreignKeyViolations()`: delegates to the adapter, see
  [How-to § Assert foreign key integrity](/preview/packages/migration-preflight/how-to/#assert-foreign-key-integrity).

### Ports

Source: `packages/migration-preflight/src/migrationChain.ports.ts`.

| Type                | Shape                                                        |
| ------------------- | ------------------------------------------------------------ |
| `SqlValue`          | `string \| number \| null`                                   |
| `SqlRow`            | `Record<string, unknown>`                                    |
| `SqlStatement`      | `{ sql: string; params: readonly SqlValue[] }`               |
| `Migration`         | `{ idx: number; tag: string; sql: string }`                  |
| `SqlDialect`        | `{ placeholder: (index: number) => string }`                 |
| `MigrationDatabase` | `{ dialect, run, query, transaction, foreignKeyViolations }` |

```ts
interface MigrationDatabase {
  readonly dialect: SqlDialect;
  run: (sql: string, parameters?: readonly SqlValue[]) => Promise<void> | void;
  query: (sql: string, parameters?: readonly SqlValue[]) => Promise<SqlRow[]> | SqlRow[];
  transaction: (work: () => Promise<void> | void) => Promise<void> | void;
  foreignKeyViolations: () => Promise<SqlRow[]> | SqlRow[];
}
```

Every operation may be sync or async, so one `MigrationChain` drives both a synchronous driver
(`node:sqlite`) and an async-only one (PGlite).

### `migrationSql`

| Export                              | Signature                                                               |
| ----------------------------------- | ----------------------------------------------------------------------- |
| `splitIntoStatements(migrationSql)` | `(sql: string) => string[]`, splits on `--> statement-breakpoint`       |
| `renderInsert(table, row)`          | `(table: string, row: Record<string, SqlValue \| undefined>) => string` |

### `migration-preflight/sources`

| Export                           | Signature                                                        |
| -------------------------------- | ---------------------------------------------------------------- |
| `fromFolder(dir)`                | `(dir: string) => Migration[]`, detects Drizzle, Prisma or SQL   |
| `drizzleFileSource`              | `MigrationSource`, reads a Drizzle `out/` directory              |
| `loadMigrationsFromDisk(outDir)` | `(outDir: string) => Migration[]`, same, named directly          |
| `prismaFileSource`               | `MigrationSource`, reads a Prisma `prisma/migrations/` directory |
| `sqlFileSource`                  | `MigrationSource`, reads a flat folder of `<tag>.sql` files      |
| `MigrationSource` (type)         | `(migrationsDir: string) => readonly Migration[]`                |

Any other migration tool isn't a bundled export: write your own `MigrationSource`, see
[How-to § Read another migration format](/preview/packages/migration-preflight/how-to/#read-another-migration-format).

## `@migration-preflight/sqlite` API

| Export                                                         | From        |
| -------------------------------------------------------------- | ----------- |
| `sqlite(): MigrationDatabase`                                  | `.`         |
| `runDrizzleBetterSqliteMigrations({ migrationsFolder }): void` | `./drizzle` |

`dialect.placeholder` renders SQLite's `?`. `foreignKeyViolations()` runs
`PRAGMA foreign_key_check`.

## `@migration-preflight/postgres` API

| Export                                                                     | From        |
| -------------------------------------------------------------------------- | ----------- |
| `postgres(client?: PGlite): MigrationDatabase`                             | `.`         |
| `runDrizzlePgliteMigrations({ migrationsFolder, client? }): Promise<void>` | `./drizzle` |

`dialect.placeholder` renders Postgres's `$1`, `$2`, etc. `foreignKeyViolations()` always returns
`[]`, see [Explanation](/preview/packages/migration-preflight/explanation/#postgres-checks-foreign-keys-on-write). Pass your own
`client` for a PGlite extension (see
[How-to § Load a Postgres extension](/preview/packages/migration-preflight/how-to/#load-a-postgres-extension)); without one, a bare
in-memory `PGlite` instance is created (and, for `runDrizzlePgliteMigrations`, closed) for you.