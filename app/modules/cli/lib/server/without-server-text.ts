import { Array as Arr, Predicate, Record, Schema, String as Str } from "effect";

const SAID_FIELDS: ReadonlySet<string> = new Set(["errorText", "messageText", "whereText"]);
const KEY_START = "server.";

const isSaid = Schema.is(Schema.Struct({ key: Schema.String, values: Schema.Record(Schema.String, Schema.Unknown) }));

function isServerTextField(value: unknown, name: string): boolean {
  return SAID_FIELDS.has(name) && isSaid(value) && Str.startsWith(KEY_START)(value.key);
}

function isPlainObject(value: unknown): value is Readonly<Record<string, unknown>> {
  return Predicate.isObject(value) && Object.getPrototypeOf(value) === Object.prototype;
}

function withoutServerText(value: unknown): unknown {
  if (Arr.isArray(value)) {
    return Arr.map(value, withoutServerText);
  }
  if (!isPlainObject(value)) {
    return value;
  }
  const kept = Record.filter(value, (field, name) => !isServerTextField(field, name));
  return Record.map(kept, withoutServerText);
}

export { withoutServerText };
