import { Array as Arr, Option, Struct } from "effect";
import { pairs, timeText } from "./text-shapes.ts";
import type { CallFailure } from "./adapters/call-failure.ts";
import type { Registration } from "./registrations.ts";
import type { RunnerEvent } from "./runner-log.ts";

interface Run {
  readonly agent: string;
  readonly messages: readonly number[];
}

interface EndedRun extends Run {
  readonly error?: CallFailure;
  readonly exitCode: number;
  readonly reason?: string;
}

function messagesOf({ messages }: Run): string {
  return `messages ${Arr.join(Arr.map(messages, String), ", ")}`;
}

function endedRunText(run: EndedRun): string {
  const why = Arr.getSomes([
    Option.fromUndefinedOr(run.reason),
    Option.map(Option.fromUndefinedOr(run.error), ({ message }) => message),
  ]);
  const ended = `${run.agent}'s wake run (${messagesOf(run)}) ended with exit code ${String(run.exitCode)}`;
  return `${Arr.join([ended, ...why], ": ")}.`;
}

function skippedRunText(run: Run): string {
  return `Started no wake run for ${run.agent}: ${messagesOf(run)} are read already.`;
}

function waitingForRunText(run: Run): string {
  return `Waiting for ${run.agent}'s wake run (${messagesOf(run)}) to end.`;
}

function waitingMentionText({ agent, message }: { readonly agent: string; readonly message: number }): string {
  return `Message ${String(message)} waits for ${agent}'s next wake run.`;
}

function reconnectedText({ agent }: Pick<Run, "agent">): string {
  return `Listening for ${agent}'s mentions again.`;
}

function replacedText({ agent }: Pick<Run, "agent">): string {
  return `Another watch for ${agent} replaced the runner's. It listens again once that one ends.`;
}

function wakingText({ waking }: { readonly waking: readonly string[] }): string {
  return `Waking on mentions: ${Arr.join(waking, ", ")}.`;
}

function unregisteredText({ agent }: Pick<Run, "agent">): string {
  return `${agent} is unregistered, so the runner no longer wakes it.`;
}

function registeredText({ agent, directory, wakeCommand }: Registration): string {
  return `Registered ${agent} in ${directory}, woken by: ${Arr.join(wakeCommand, " ")}`;
}

function eventText(event: RunnerEvent): string {
  const details = pairs(Struct.omit(event, ["agent", "at", "type"]));
  return Arr.join(Arr.filter([timeText(event.at), event.agent, event.type, details], Boolean), "  ");
}

function eventsText(events: readonly RunnerEvent[]): string {
  if (!Arr.isReadonlyArrayNonEmpty(events)) {
    return "No runner events.";
  }
  return Arr.join(Arr.map(events, eventText), "\n");
}

export {
  type EndedRun,
  type Run,
  endedRunText,
  eventsText,
  reconnectedText,
  registeredText,
  replacedText,
  skippedRunText,
  unregisteredText,
  waitingForRunText,
  waitingMentionText,
  wakingText,
};
