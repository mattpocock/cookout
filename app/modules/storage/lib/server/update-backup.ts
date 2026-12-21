import { Effect, Option, Schema } from "effect";
import type { Redacted } from "effect";
import type { StorageUnavailable } from "./errors.ts";
import { openPostgres } from "./adapters/postgres.ts";
import { openSqlite } from "./adapters/sqlite.ts";

const NO_VERSION = 0;

const VersionRow = Schema.Struct({ version: Schema.Int });

function backUpSqlite({
  from,
  to,
}: {
  readonly from: string;
  readonly to: string;
}): Effect.Effect<void, StorageUnavailable> {
  return Effect.scoped(Effect.flatMap(openSqlite(from), (db) => db.run("VACUUM INTO ?", to)));
}

function postgresSchemaVersion({
  url,
}: {
  readonly url: Redacted.Redacted;
}): Effect.Effect<number, StorageUnavailable> {
  return Effect.scoped(
    Effect.gen(function* readSchemaVersion() {
      const db = yield* openPostgres(url);
      const exists = yield* db.get("SELECT to_regclass('schema_version') IS NOT NULL AS found");
      if (!Schema.is(Schema.Struct({ found: Schema.Literal(true) }))(exists)) {
        return NO_VERSION;
      }
      const row = yield* db.get("SELECT version FROM schema_version");
      return Option.match(Schema.decodeUnknownOption(VersionRow)(row), {
        onNone: () => NO_VERSION,
        onSome: ({ version }) => version,
      });
    }),
  );
}

export { backUpSqlite, postgresSchemaVersion };
