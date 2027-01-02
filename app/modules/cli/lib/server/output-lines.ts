import { Console, Effect, Schema } from "effect";
import { withLocalTimes } from "./local-time.ts";
import { withoutServerText } from "./without-server-text.ts";

const PRETTY = 2;
const toLine = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));
const toPretty = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown, { space: PRETTY }));

function printed(value: unknown): unknown {
  return withLocalTimes(withoutServerText(value));
}

function jsonLine(value: unknown): Effect.Effect<string> {
  return Effect.orDie(toLine(printed(value)));
}

function printJsonLine(value: unknown): Effect.Effect<void> {
  return Effect.flatMap(jsonLine(value), Console.log);
}

function printPrettyJson(value: unknown): Effect.Effect<void> {
  return toPretty(printed(value)).pipe(Effect.orDie, Effect.flatMap(Console.log));
}

function printText(text: string): Effect.Effect<void> {
  return Console.log(text);
}

function printStderrText(text: string): Effect.Effect<void> {
  return Console.error(text);
}

function printStderrJsonLine(value: unknown): Effect.Effect<void> {
  return Effect.flatMap(jsonLine(value), Console.error);
}

export { jsonLine, printJsonLine, printPrettyJson, printStderrJsonLine, printStderrText, printText };
