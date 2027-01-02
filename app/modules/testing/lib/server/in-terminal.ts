import { Array as Arr, Effect } from "effect";
import type { CommandLineNeeds, ServeOptions } from "./command-line.ts";
import { exitCodeOf, runCookout, serveCommandLine } from "./command-line.ts";
import { linesOnce, textOf } from "./console-lines.ts";
import type { Scope } from "effect";
import { StdoutTerminal } from "../../../cli/server.ts";
import { TestConsole } from "effect/testing";

interface InTerminal {
  readonly commands: readonly (readonly string[])[];
  readonly env: Readonly<Record<string, string>>;
}

function textsInTerminal({ commands, env }: InTerminal): Effect.Effect<readonly string[], never, CommandLineNeeds> {
  const runs = Arr.map(commands, (args) => runCookout({ args, env, stdoutTerminal: true }));
  return Effect.map(
    Effect.all(runs, { concurrency: 1 }),
    Arr.map(({ stdout }) => stdout),
  );
}

function boardStartText(options: ServeOptions): Effect.Effect<string, never, CommandLineNeeds | Scope.Scope> {
  const { env, program } = serveCommandLine(options);
  return Effect.gen(function* startInTerminal() {
    const console = yield* TestConsole.make;
    const inTerminal = Effect.provideService(program, StdoutTerminal, true);
    yield* Effect.forkScoped(exitCodeOf({ console, env, program: inTerminal }));
    yield* linesOnce(console.logLines)("Listening on");
    return yield* Effect.map(console.logLines, textOf);
  });
}

export { boardStartText, textsInTerminal };
