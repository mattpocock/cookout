import { Array as Arr, Effect, Option } from "effect";
import type { BackgroundAgent, CommandLineNeeds, FakeClaudeLine, TestCookout } from "../../../testing/server.ts";
import {
  ackAs,
  backgroundAgent,
  commandLineServices,
  eventsOfKind,
  mention,
  parseLine,
  runCookout,
  runnerEventsIn,
  testCookout,
  untilEvents,
  untilEventsNow,
  whilePassingTime,
  wokenOnce,
} from "../../../testing/server.ts";
import { expect, it } from "@effect/vitest";
import type { MessageId } from "../../../messages/index.ts";
import type { Scope } from "effect";
import { TestClock } from "effect/testing";

const BRIGID = "brigid";
const ONE = 1;
const TWO = 2;
const FOUR = 4;
const IN_ORDER = { concurrency: 1, discard: true } as const;

type Needs = CommandLineNeeds | TestCookout | Scope.Scope;

interface Replaced {
  readonly fresh: FakeClaudeLine;
  readonly live: BackgroundAgent;
}

function lastStart({ claude }: BackgroundAgent): Effect.Effect<FakeClaudeLine> {
  return Effect.map(claude.lines, (lines) => Option.getOrThrow(Arr.findLast(lines, ({ event }) => event === "start")));
}

const stuck: Effect.Effect<Pick<Replaced, "live"> & { readonly id: MessageId }, never, Needs> = Effect.gen(
  function* openSessionThatRefuses() {
    const live = yield* backgroundAgent({});
    yield* wokenOnce(live);
    yield* Effect.forEach(["deaf", "unstoppable"] as const, live.claude.mark, IN_ORDER);
    yield* live.claude.until("deaf");
    const id = yield* mention({ ada: live.on.ada, text: "@brigid are you stuck?" });
    yield* untilEventsNow({ live, type: "live-retry" });
    return { id, live };
  },
);

const replaced: Effect.Effect<Replaced, never, Needs> = Effect.gen(function* replacedByFresh() {
  const { id, live } = yield* stuck;
  yield* TestClock.adjust("60 seconds");
  yield* untilEvents({ live, type: "recovered" });
  yield* live.claude.until("turn", TWO);
  yield* Effect.andThen(ackAs({ id, live }), untilEvents({ count: TWO, live, type: "exit" }));
  const fresh = yield* lastStart(live);
  return { fresh, live };
});

it.effect("a fresh session's first command, run as soon as it gets its prompt, acts as the agent", () =>
  Effect.gen(function* firstCommand() {
    const { live } = yield* stuck;
    yield* live.claude.runsFirst({ args: ["whoami"], env: { ...live.brigid.env, COOKOUT_TOKEN: "" } });
    yield* TestClock.adjust("60 seconds");
    const { exitCode, output = "" } = yield* whilePassingTime(live.claude.until("first-command"));

    expect({ exitCode, said: parseLine(output) }).toMatchObject({
      exitCode: 0,
      said: { identity: { name: BRIGID }, source: "agent session token" },
    });
  }).pipe(Effect.provide([testCookout(), commandLineServices])),
);

it.effect("a fresh session acts as the agent", () =>
  Effect.gen(function* freshActsAsAgent() {
    const { fresh, live } = yield* replaced;
    const env = { ...live.brigid.env, CLAUDE_CODE_SESSION_ID: fresh.sessionId ?? "" };
    const { stdout } = yield* runCookout({ args: ["whoami"], env });

    expect(parseLine(stdout)).toMatchObject({ identity: { name: BRIGID }, source: "agent session token" });
  }).pipe(Effect.provide([testCookout(), commandLineServices])),
);

it.effect("later mentions go into the fresh session, on the runner's one live connection", () =>
  Effect.gen(function* laterMentions() {
    const { live } = yield* replaced;
    yield* mention({ ada: live.on.ada, text: "@brigid still with us?" });
    const { line } = yield* live.claude.until("live");
    const events = yield* runnerEventsIn(live.on);

    expect(line).toContain("still with us?");
    expect(eventsOfKind({ agent: BRIGID, type: "connect" })(events)).toHaveLength(ONE);
  }).pipe(Effect.provide([testCookout(), commandLineServices])),
);

it.effect("a mention after the fresh session has ended resumes that session", () =>
  Effect.gen(function* nextWake() {
    const { fresh, live } = yield* replaced;
    yield* Effect.forEach(["finish-job", "stop"] as const, live.claude.mark, IN_ORDER);
    yield* live.claude.gone;
    yield* mention({ ada: live.on.ada, text: "@brigid one more thing" });
    yield* live.claude.until("start", FOUR);
    const { isNew, prompt, sessionId } = yield* lastStart(live);

    expect({ isNew, sessionId }).toStrictEqual({ isNew: false, sessionId: fresh.sessionId });
    expect(prompt).toContain("one more thing");
  }).pipe(Effect.provide([testCookout(), commandLineServices])),
);
