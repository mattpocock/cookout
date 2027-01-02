import type { EndedRun, Run } from "./runner-texts.ts";
import { endedRunText, unregisteredText, wakingText } from "./runner-texts.ts";
import { printErrorLine, printLine, printNote } from "./output.ts";
import type { CallFailure } from "./adapters/call-failure.ts";
import type { Effect } from "effect";

interface FailedRun extends Run {
  readonly error: CallFailure;
}

interface StoppedWaking {
  readonly agent: string;
  readonly dropped: boolean;
  readonly error: CallFailure;
}

function sayRunEnded(run: EndedRun): Effect.Effect<void> {
  return printLine({ line: { ...run, type: "wake-run" }, text: endedRunText });
}

function sayRunFailed({ agent, error, messages }: FailedRun): Effect.Effect<void> {
  return printErrorLine({ agent, error, messages });
}

function sayStoppedWaking({ agent, dropped, error }: StoppedWaking): Effect.Effect<void> {
  return printErrorLine({ agent, dropped, error });
}

function sayUnregistered(agent: string): Effect.Effect<void> {
  return printNote({ line: { agent, unregistered: true }, text: unregisteredText });
}

function sayWaking(waking: readonly string[]): Effect.Effect<void> {
  return printNote({ line: { waking }, text: wakingText });
}

export { sayRunEnded, sayRunFailed, sayStoppedWaking, sayUnregistered, sayWaking };
