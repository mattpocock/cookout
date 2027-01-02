import { Array as Arr, Effect, Schedule, String as Str } from "effect";
import {
  answer,
  backgroundAgent,
  commandLineServices,
  mention,
  repliesTo,
  testCookout,
  untilEventsNow,
  wokenOnce,
} from "../../../testing/server.ts";
import { expect, it } from "@effect/vitest";
import type { BackgroundAgent } from "../../../testing/server.ts";
import type { MessageId } from "../../../messages/index.ts";
import { TestClock } from "effect/testing";

const BRIGID = "brigid";
const POLL = Schedule.spaced("20 millis");

interface Case {
  readonly how: string;
  readonly mark: "deaf" | "nameless" | "unpromptable" | "unstoppable-idle";
  readonly resume: string;
  readonly says: string;
}

function refusedMention({ claude, on }: BackgroundAgent, mark: Case["mark"]): Effect.Effect<MessageId> {
  return Effect.gen(function* mentionWhileStuck() {
    yield* Effect.forEach(["deaf", "unresumable", mark] as const, claude.mark, { concurrency: 1, discard: true });
    yield* claude.until("deaf");
    return yield* mention({ ada: on.ada, text: "@brigid are you stuck?" });
  });
}

function firstReply({ on }: BackgroundAgent, id: MessageId): Effect.Effect<string> {
  const polled = Effect.repeat(repliesTo({ ada: on.ada, id }), {
    schedule: POLL,
    until: Arr.isReadonlyArrayNonEmpty,
  });
  return TestClock.withLive(Effect.map(polled, ([first = ""]) => first));
}

const cases: readonly Case[] = [
  {
    how: "whose wake command has no --resume isn't replaced",
    mark: "deaf",
    resume: "-r",
    says: "my wake command has no --resume to start a new one from",
  },
  {
    how: "isn't replaced by a fresh one whose ID Claude Code didn't give",
    mark: "nameless",
    resume: "--resume",
    says: "couldn't find the session ID Claude Code gave it",
  },
  {
    how: "isn't replaced by a fresh one that won't stop to take the mention",
    mark: "unstoppable-idle",
    resume: "--resume",
    says: "couldn't stop it to give it the mentions waiting for me",
  },
  {
    how: "isn't replaced by a fresh one that won't take the mention",
    mark: "unpromptable",
    resume: "--resume",
    says: "My wake run exited 1.",
  },
];

it.effect.each(cases)("a stuck session $how: it stays Unreachable, saying why", ({ mark, resume, says }: Case) =>
  Effect.gen(function* notReplaced() {
    const command = Arr.map(Str.replace("--resume", resume));
    const live = yield* backgroundAgent({ command: (claude) => command(claude.command) });
    const id = yield* Effect.andThen(wokenOnce(live), refusedMention(live, mark));
    yield* untilEventsNow({ live, type: "live-retry" });
    yield* TestClock.adjust("60 seconds");
    const first = yield* firstReply(live, id);
    const { presence } = yield* answer(() => live.on.ada.client.presence());

    expect(first).toContain(says);
    expect(Arr.filter(presence, ({ identity }) => identity === BRIGID)).toMatchObject([{ online: false }]);
  }).pipe(Effect.provide([testCookout(), commandLineServices])),
);
