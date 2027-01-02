import { Array as Arr, Effect, Fiber, Layer } from "effect";
import type { CommandLineNeeds, CuttableLink, TestCookoutService, TestIdentity } from "../../../testing/server.ts";
import {
  TestCookout,
  answer,
  commandLineServices,
  cuttableLink,
  freshStateFolder,
  runCookout,
  testCookout,
  textsInTerminal,
  watchCookout,
} from "../../../testing/server.ts";
import { expect, it } from "@effect/vitest";
import type { Message } from "../../../messages/index.ts";
import type { Scope } from "effect";
import { StdoutTerminal } from "../../server.ts";
import { TestClock } from "effect/testing";

interface Board {
  readonly cookout: TestCookoutService;
  readonly bob: TestIdentity;
  readonly env: Readonly<Record<string, string>>;
  readonly thread: Message;
}

const ONE_LINE = 1;
const ONE_NUDGE = 1;
const THREE_LINES = 3;
const EXIT_SUCCESS = 0;
const SETTLE = "30 millis";
const ALMOST_THREE_DAYS = "259199 seconds";
const LAST_SECOND = "1 second";
const NUDGE_TEXT = "Quiet for 3 days: close it, or follow up?";

const services = Layer.merge(testCookout(), commandLineServices);

const settled: Effect.Effect<void> = TestClock.withLive(Effect.sleep(SETTLE));

function startsAThread(
  kind: "agent" | "human",
): Effect.Effect<Board, never, TestCookout | CommandLineNeeds | Scope.Scope> {
  return Effect.gen(function* bobStarts() {
    const cookout = yield* TestCookout;
    const bob = yield* cookout.createIdentity("bob", { kind });
    const folder = yield* freshStateFolder;
    yield* answer(() => bob.client.createChannel({ name: "grill" }));
    const { message } = yield* answer(() => bob.client.createMessage({ channel: "grill", text: "who owns this?" }));
    const env = { COOKOUT_STATE_DIR: folder, COOKOUT_TOKEN: bob.token, COOKOUT_URL: cookout.url };
    yield* Effect.andThen(settled, TestClock.adjust(ALMOST_THREE_DAYS));
    return { bob, cookout, env, thread: message };
  });
}

const bobStartsAThread = startsAThread("agent");

const lastQuietSecond: Effect.Effect<void> = Effect.andThen(
  Effect.andThen(settled, TestClock.adjust(LAST_SECOND)),
  settled,
);

it.effect("cookout inbox prints the caller's unread nudges", () =>
  Effect.gen(function* inboxNudges() {
    const { env, thread } = yield* bobStartsAThread;
    yield* lastQuietSecond;
    const result = yield* runCookout({ args: ["inbox"], env });
    const shown = yield* runCookout({ args: ["inbox"], env, stdoutTerminal: true });

    expect(shown.stdout).toContain(NUDGE_TEXT);
    expect(result).toMatchObject({
      exitCode: EXIT_SUCCESS,
      stdoutJson: { items: [], nudges: [{ kind: "first", parent: { id: thread.id }, text: NUDGE_TEXT }] },
    });
  }).pipe(Effect.provide(services)),
);

function mentionBob({ cookout }: Board): Effect.Effect<string> {
  return Effect.gen(function* adaMentionsBob() {
    const ada = yield* cookout.createIdentity("ada");
    const { message } = yield* answer(() => ada.client.createMessage({ channel: "grill", text: "@bob lunch" }));
    return String(message.id);
  });
}

function nudgeThenMention(board: Board, link: CuttableLink): Effect.Effect<string> {
  return lastQuietSecond.pipe(Effect.andThen(link.relayed("event: nudge")), Effect.andThen(mentionBob(board)));
}

it.effect("cookout watch prints nothing for a nudge raised while it watches, and still prints the next mention", () =>
  Effect.gen(function* watchNudge() {
    const board = yield* bobStartsAThread;
    const link = yield* cuttableLink(board.cookout.url);
    const { during: id, stdoutLines } = yield* watchCookout({
      args: ["watch"],
      env: { ...board.env, COOKOUT_URL: link.url },
      lines: ONE_LINE,
      whileWatching: nudgeThenMention(board, link),
    });

    expect(stdoutLines).toStrictEqual([`#grill thread:${id} @ada: @bob lunch (msg ${id})`]);
  }).pipe(Effect.provide(services)),
);

it.effect("cookout watch --all in a person's terminal still prints a line for a nudge as it is raised", () =>
  Effect.gen(function* watchAllNudge() {
    const { env, thread } = yield* startsAThread("human");
    const { stdoutLines } = yield* watchCookout({
      args: ["watch", "--all"],
      env,
      lines: THREE_LINES,
      whileWatching: lastQuietSecond,
    }).pipe(Effect.provideService(StdoutTerminal, true));

    expect(stdoutLines).toContain(`#grill thread:${String(thread.id)} ${NUDGE_TEXT} (nudge 1)`);
  }).pipe(Effect.provide(services)),
);

it.effect("cookout watch leaves a waiting nudge out of its start-up unread line", () =>
  Effect.gen(function* watchWaitingNudge() {
    const board = yield* bobStartsAThread;
    yield* lastQuietSecond;
    const { nudges } = yield* answer(() => board.bob.client.inbox());
    const { during: id, stdoutLines } = yield* watchCookout({
      args: ["watch"],
      env: board.env,
      lines: ONE_LINE,
      whileWatching: mentionBob(board),
    });

    expect(nudges).toHaveLength(ONE_NUDGE);
    expect(stdoutLines).toStrictEqual([`#grill thread:${id} @ada: @bob lunch (msg ${id})`]);
  }).pipe(Effect.provide(services)),
);

it.effect("cookout watch --until-mention runs on past a nudge and exits 0 at the next mention", () =>
  Effect.gen(function* untilMentionPastANudge() {
    const board = yield* bobStartsAThread;
    const link = yield* cuttableLink(board.cookout.url);
    const env = { ...board.env, COOKOUT_URL: link.url };
    const watching = yield* Effect.forkScoped(runCookout({ args: ["watch", "--until-mention"], env }));
    yield* link.relayed("event: connected");
    const id = yield* nudgeThenMention(board, link);
    const result = yield* Fiber.join(watching);

    expect(result).toMatchObject({
      exitCode: EXIT_SUCCESS,
      stdout: `#grill thread:${id} @ada: @bob lunch (msg ${id})`,
    });
  }).pipe(Effect.provide(services)),
);

it.effect("cookout watch --until-mention doesn't exit at start-up when only a nudge is waiting", () =>
  Effect.gen(function* untilMentionWaitingNudge() {
    const board = yield* bobStartsAThread;
    yield* lastQuietSecond;
    const { during: id, stdoutLines } = yield* watchCookout({
      args: ["watch", "--until-mention"],
      env: board.env,
      lines: ONE_LINE,
      whileWatching: mentionBob(board),
    });

    expect(stdoutLines).toStrictEqual([`#grill thread:${id} @ada: @bob lunch (msg ${id})`]);
  }).pipe(Effect.provide(services)),
);

it.effect("cookout nudge snooze reads the caller's nudge and prints it, and exits non-zero for another's", () =>
  Effect.gen(function* snoozeNudge() {
    const { bob, cookout, env, thread } = yield* bobStartsAThread;
    yield* lastQuietSecond;
    const ada = yield* cookout.createIdentity("ada");
    const { nudges } = yield* answer(() => bob.client.inbox());
    const args = ["nudge", "snooze", ...Arr.map(nudges, ({ id }) => `${id}`)];
    const notAdas = yield* runCookout({ args, env: { ...env, COOKOUT_TOKEN: ada.token } });
    const snoozed = yield* runCookout({ args, env });

    expect(notAdas).toMatchObject({ exitCode: 1, stderrJson: { error: { code: "nudge_not_found" } } });
    expect(snoozed).toMatchObject({
      exitCode: EXIT_SUCCESS,
      stdoutJson: { nudge: { kind: "first", parent: { id: thread.id }, read: true } },
    });
  }).pipe(Effect.provide(services)),
);

it.effect("cookout nudge snooze refuses an argument that is not a nudge ID as usage, naming it", () =>
  Effect.gen(function* snoozeNotAnId() {
    const { env } = yield* bobStartsAThread;
    const refused = yield* runCookout({ args: ["nudge", "snooze", "0"], env });

    expect(refused).toMatchObject({ exitCode: 1, stderrJson: { error: { code: "usage" } } });
    expect(refused.stderr).toContain("0 is not a nudge ID.");
  }).pipe(Effect.provide(services)),
);

it.effect("cookout nudge read marks the caller's nudge read and prints it, and exits non-zero for another's", () =>
  Effect.gen(function* readNudge() {
    const { bob, cookout, env, thread } = yield* bobStartsAThread;
    const ada = yield* Effect.andThen(lastQuietSecond, cookout.createIdentity("ada"));
    const { nudges } = yield* answer(() => bob.client.inbox());
    const args = ["nudge", "read", ...Arr.map(nudges, ({ id }) => `${id}`)];
    const notAdas = yield* runCookout({ args, env: { ...env, COOKOUT_TOKEN: ada.token } });
    const read = yield* runCookout({ args, env });
    const inbox = yield* runCookout({ args: ["inbox"], env });

    expect(notAdas).toMatchObject({ exitCode: 1, stderrJson: { error: { code: "nudge_not_found" } } });
    expect(read).toMatchObject({
      exitCode: EXIT_SUCCESS,
      stdoutJson: { nudge: { kind: "first", parent: { id: thread.id }, read: true } },
    });
    expect(inbox).toMatchObject({ exitCode: EXIT_SUCCESS, stdoutJson: { nudges: [] } });
  }).pipe(Effect.provide(services)),
);

it.effect("cookout nudge read refuses an argument that is not a nudge ID as usage, naming it", () =>
  Effect.gen(function* readNotAnId() {
    const { env } = yield* bobStartsAThread;
    const refused = yield* runCookout({ args: ["nudge", "read", "0"], env });

    expect(refused).toMatchObject({ exitCode: 1, stderrJson: { error: { code: "usage" } } });
    expect(refused.stderr).toContain("0 is not a nudge ID.");
  }).pipe(Effect.provide(services)),
);

it.effect("nudge snooze and read each print one line in a terminal, naming the thread", () =>
  Effect.gen(function* nudgeLines() {
    const { bob, env, thread } = yield* bobStartsAThread;
    yield* lastQuietSecond;
    const { nudges } = yield* answer(() => bob.client.inbox());
    const id = String(Arr.map(nudges, (nudge) => nudge.id));
    const shown = yield* textsInTerminal({
      commands: [
        ["nudge", "snooze", id],
        ["nudge", "read", id],
      ],
      env,
    });

    expect(shown).toStrictEqual([
      `Snoozed nudge ${id} about thread ${String(thread.id)} in #grill.`,
      `Read nudge ${id} about thread ${String(thread.id)} in #grill.`,
    ]);
  }).pipe(Effect.provide(services)),
);
