import { Console, Effect, Schema } from "effect";
import { withoutServerText } from "./without-server-text.ts";

const toLine = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

function printJsonLine(value: unknown): Effect.Effect<void> {
  return toLine(withoutServerText(value)).pipe(Effect.orDie, Effect.flatMap(Console.log));
}

function printText(text: string): Effect.Effect<void> {
  return Console.log(text);
}

function printStderrText(text: string): Effect.Effect<void> {
  return Console.error(text);
}

function printStderrJsonLine(value: unknown): Effect.Effect<void> {
  return toLine(withoutServerText(value)).pipe(Effect.orDie, Effect.flatMap(Console.error));
}

export { printJsonLine, printStderrJsonLine, printStderrText, printText };
