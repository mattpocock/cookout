/**
 * The Schema of a `ServerText`, text the server says as a key and values (`server-text.ts`), for each answer that
 * carries one.
 */
import { Schema } from "effect";
import type { ServerText } from "./server-text.ts";
import { matchesWire } from "../http/index.ts";

const ServerTextValueSchema = Schema.Union([Schema.String, Schema.Finite, Schema.Array(Schema.String)]);

/** The Schema of a `ServerText`. */
export const ServerTextSchema = matchesWire<ServerText>()(
  Schema.Struct({ key: Schema.String, values: Schema.Record(Schema.String, ServerTextValueSchema) }),
);
