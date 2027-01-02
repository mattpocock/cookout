import { Array as Arr, Effect, Predicate } from "effect";
import { TestCookout, answer, commandLineServices, runCookout, testCookout } from "../../../testing/server.ts";
import { expect, it } from "@effect/vitest";
import type { TestCookoutService } from "../../../testing/server.ts";

const ONE_AT_A_TIME = { concurrency: 1 } as const;
const UNREACHABLE = "the trigger URL couldn't be reached";
const COMMANDS: readonly (readonly string[])[] = [
  ["identity", "trigger", "get", "triage"],
  ["inbox"],
  ["login", "list"],
  ["message", "list", "no-such"],
];
const KEYS = /"(?:error|message|where)Text"/u;

function unreachedAgent(cookout: TestCookoutService): Effect.Effect<string> {
  return Effect.gen(function* mentionUnreached() {
    const matt = yield* cookout.createIdentity("matt", { kind: "human" });
    yield* cookout.createIdentity("triage", { owner: "matt" });
    yield* answer(() => cookout.client.createChannel({ name: "grill" }));
    yield* answer(() => matt.client.setTrigger("triage", { token: "secret", url: "https://routines.example.com" }));
    yield* cookout.triggers.answerNext([{ error: UNREACHABLE }]);
    yield* answer(() => matt.client.createMessage({ channel: "grill", text: "@triage wake up" }));
    yield* Effect.repeat(
      answer(() => matt.client.inbox()),
      { until: ({ alerts }) => Arr.some(alerts, Predicate.hasProperty("agent")) },
    );
    return matt.token;
  });
}

it.effect("the CLI prints the server's text in English alone, with no keys", () =>
  Effect.gen(function* englishAlone() {
    const cookout = yield* TestCookout;
    const token = yield* unreachedAgent(cookout);
    const env = { COOKOUT_TOKEN: token, COOKOUT_URL: cookout.url };
    const printed = yield* Effect.forEach(COMMANDS, (args) => runCookout({ args, env }), ONE_AT_A_TIME);

    expect(printed).toMatchObject([
      { stdoutJson: { trigger: { lastResult: { error: UNREACHABLE, ok: false } } } },
      { stdoutJson: { nudges: [] } },
      { stdoutJson: { sessions: [{ where: "web browser" }] } },
      {
        stderrJson: {
          error: { code: "channel_not_found", message: "There is no channel named no-such.", status: 404 },
        },
      },
    ]);
    expect(Arr.filter(printed, ({ stderr, stdout }) => KEYS.test(`${stdout}${stderr}`))).toStrictEqual([]);
  }).pipe(Effect.provide([testCookout({ triggers: "scripted" }), commandLineServices])),
);

it.effect("a message whose own data has a field named like a key's keeps it", () =>
  Effect.gen(function* ownData() {
    const cookout = yield* TestCookout;
    const env = { COOKOUT_TOKEN: cookout.adminSession, COOKOUT_URL: cookout.url };
    yield* answer(() => cookout.client.createChannel({ name: "grill" }));
    yield* answer(() => cookout.client.addCommand({ name: "deploy", schema: {}, url: cookout.webhook.url }));
    const data = { messageText: { key: "release", values: {} } };
    yield* answer(() => cookout.client.callCommand("deploy", { channel: "grill", data }));
    const listed = yield* runCookout({ args: ["message", "list", "grill"], env });

    expect(listed).toMatchObject({ stdoutJson: { messages: [{ data: { data } }] } });
  }).pipe(Effect.provide([testCookout(), commandLineServices])),
);
