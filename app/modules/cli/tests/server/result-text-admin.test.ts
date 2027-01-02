import { Array as Arr, Effect, FileSystem, Layer, Option, Path, String as Str } from "effect";
import {
  TestCookout,
  answer,
  commandLineServices,
  freshStateFolder,
  runCookout,
  testCookout,
  textsInTerminal,
} from "../../../testing/server.ts";
import { expect, it } from "@effect/vitest";

const TIME = String.raw`\d{4}-\d{2}-\d{2} \d{2}:\d{2} [+-]\d{2}:\d{2}`;
const ID = "[0-9a-f]{16}";
const SIZE = 3;

const services = Layer.merge(testCookout(), commandLineServices);

const adminEnv = Effect.map(TestCookout, ({ adminSession, url }) => ({
  COOKOUT_TOKEN: adminSession,
  COOKOUT_URL: url,
}));

const adaEnv = Effect.gen(function* adaWithAnAgent() {
  const cookout = yield* TestCookout;
  const ada = yield* cookout.createIdentity("ada", { kind: "human" });
  const env = { COOKOUT_TOKEN: ada.token, COOKOUT_URL: cookout.url };
  yield* textsInTerminal({
    commands: [["identity", "create", "scout", "--kind", "agent", "--display-name", "Scout"]],
    env,
  });
  return env;
});

function matching(pattern: string): unknown {
  return expect.stringMatching(new RegExp(`^${pattern}$`, "u"));
}

const KEY_ID = /[0-9a-f]{16}/u;

function firstKeyIn(text: string): string {
  const [first = ""] = Option.getOrThrow(Str.match(KEY_ID)(text));
  return first;
}

it.effect("schedule verbs print a table, fields and one line per change in a terminal", () =>
  Effect.gen(function* schedules() {
    const cookout = yield* TestCookout;
    yield* answer(() => cookout.client.createChannel({ name: "plans" }));
    const env = yield* adminEnv;
    const cron = ["--cron", "0 9 * * 1", "--tz", "Europe/London"];
    const shown = yield* textsInTerminal({
      commands: [
        ["schedule", "list"],
        ["schedule", "create", "plans", "Standup", ...cron],
        ["schedule", "create", "plans", "Once", "--at", "2099-01-01T12:00Z"],
        ["schedule", "list", "plans"],
        ["schedule", "get", "1"],
        ["schedule", "pause", "1"],
        ["schedule", "resume", "1"],
        ["schedule", "delete", "1"],
      ],
      env,
    });
    const next = `${TIME}, ${TIME}, ${TIME}`;

    expect(shown).toStrictEqual([
      "No Scheduled messages.",
      matching(String.raw`Created Scheduled message 1 in #plans\. Next: ${next}\.`),
      matching(String.raw`Created Scheduled message 2 in #plans\. Next: ${TIME}\.`),
      matching(
        String.raw`ID +CHANNEL +CREATOR +TIMING +STATUS +TEXT\n` +
          String.raw`1 +#plans +@admin +0 9 \* \* 1 \(Europe/London\) +active +Standup\n` +
          String.raw`2 +#plans +@admin +once at ${TIME} +active +Once`,
      ),
      matching(
        String.raw`Scheduled message: 1\nChannel: +#plans\nCreator: +@admin\nTiming: +0 9 .*\nStatus: +active\n` +
          String.raw`Next runs: +${next}\nText: +Standup`,
      ),
      "Paused Scheduled message 1 in #plans.",
      matching(String.raw`Resumed Scheduled message 1 in #plans\. Next: ${next}\.`),
      matching(String.raw`Deleted Scheduled message 1 in #plans\.(?: Next: .*)?`),
    ]);
  }).pipe(Effect.provide(services)),
);

it.effect("Webhook command verbs print a table, the secret once and the call's thread in a terminal", () =>
  Effect.gen(function* webhookCommands() {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const cookout = yield* TestCookout;
    yield* answer(() => cookout.client.createChannel({ name: "ops" }));
    const schema = yield* Effect.map(freshStateFolder, (folder) => path.join(folder, "schema.json"));
    yield* Effect.orDie(fs.writeFileString(schema, "{}"));
    const env = yield* adminEnv;
    const url = "https://hooks.example.com/deploy";
    const shown = yield* textsInTerminal({
      commands: [
        ["command", "list"],
        ["command", "add", "deploy", "--url", url, "--schema", schema, "--description", "Deploys"],
        ["command", "rotate", "deploy"],
        ["command", "list"],
        ["command", "call", "deploy", "--channel", "ops", "--data", "{}"],
      ],
      env,
    });

    expect(shown).toStrictEqual([
      "No Webhook commands.",
      matching(String.raw`Registered /deploy\. Its secret, shown this once, for its handler: hmac_\S+`),
      matching(String.raw`Rotated the secret of /deploy\. Its secret, shown this once, for its handler: hmac_\S+`),
      matching(String.raw`COMMAND +URL +HANDLER +DESCRIPTION\n/deploy +${url} +@deploy +Deploys`),
      matching(String.raw`Called in msg (\d+)\. The handler replies in thread \1\.`),
    ]);
  }).pipe(Effect.scoped, Effect.provide(services)),
);

it.effect("agent-key verbs print the secret once, a table and how many it ended in a terminal", () =>
  Effect.gen(function* agentKeys() {
    const env = yield* adaEnv;
    const [none, forever, brief, list = ""] = yield* textsInTerminal({
      commands: [
        ["agent-key", "list", "scout"],
        ["agent-key", "create", "scout", "ci"],
        ["agent-key", "create", "scout", "trial", "--expires", "30d"],
        ["agent-key", "list", "scout"],
      ],
      env,
    });
    const revoked = yield* textsInTerminal({
      commands: [["agent-key", "revoke", "scout", firstKeyIn(list)]],
      env,
    });
    const secret = String.raw`\nIts secret, shown this once, to set as the agent's COOKOUT_TOKEN: \S+`;

    expect([none, forever, brief, ...revoked]).toStrictEqual([
      "No live keys.",
      matching(String.raw`Created the key ci \(${ID}\), which works until revoked\.${secret}`),
      matching(String.raw`Created the key trial \(${ID}\), which works until ${TIME}\.${secret}`),
      "Revoked the key: ended 1 credential, the key's own included.",
    ]);
    expect(list).toMatch(/^ID +NAME +MADE +LAST USED +EXPIRES\n/u);
    expect(list).toMatch(new RegExp(`^${ID} +ci +${TIME} +never +never$`, "mu"));
    expect(list).toMatch(new RegExp(`^${ID} +trial +${TIME} +never +${TIME}$`, "mu"));
  }).pipe(Effect.provide(services)),
);

it.effect("an agent's sessions, and revoking them, print in a terminal, as does leaving", () =>
  Effect.gen(function* agentSessions() {
    const env = yield* adaEnv;
    const join = { args: ["join", "--as", "scout", "--print-env"], env };
    const sessions = ["identity", "sessions", "scout"];
    yield* runCookout(join);
    const first = yield* textsInTerminal({
      commands: [sessions, [...sessions, "--revoke"], [...sessions, "--revoke"], sessions],
      env,
    });
    const printed = yield* runCookout(join);
    const session = Str.replace("export COOKOUT_SESSION=", "")(printed.stdout);
    const left = yield* textsInTerminal({
      commands: [["leave"]],
      env: { COOKOUT_SESSION: session, COOKOUT_URL: env.COOKOUT_URL },
    });

    expect([...first, ...left]).toStrictEqual([
      matching(String.raw`JOINED +LAST USED +EXPIRES +HOST +SESSION URL\n${TIME} +never +${TIME}.*`),
      "Revoked its agent session.",
      "It had no live agent session to revoke.",
      "No live agent session.",
      "Left: the agent session token is revoked.",
    ]);
  }).pipe(Effect.provide(services)),
);

it.effect("approving and dismissing a join each print one line in a terminal", () =>
  Effect.gen(function* joinRequests() {
    const cookout = yield* TestCookout;
    const env = yield* adaEnv;
    const start = answer(() => cookout.clientFor().startAgentJoin({ as: "scout", host: "box" }));
    const first = yield* start;
    const second = yield* start;
    const shown = yield* textsInTerminal({
      commands: [
        ["approve-join", first.userCode],
        ["deny-join", second.userCode],
      ],
      env,
    });

    expect(shown).toStrictEqual(["Approved: box joins as @scout.", `Dismissed the join request ${second.userCode}.`]);
  }).pipe(Effect.provide(services)),
);

it.effect("asset get prints where the file went in a terminal", () =>
  Effect.gen(function* assetSaved() {
    const path = yield* Path.Path;
    const cookout = yield* TestCookout;
    const env = yield* adminEnv;
    const file = yield* Effect.map(freshStateFolder, (folder) => path.join(folder, "got.bin"));
    yield* answer(() => cookout.client.createChannel({ name: "files" }));
    const attachments = [{ bytes: new Uint8Array(SIZE), name: "a.bin" }];
    const { message } = yield* answer(() =>
      cookout.client.createMessage({ attachments, channel: "files", text: "Here" }),
    );
    const ids = Arr.map(message.attachments ?? [], ({ id }) => id);
    const shown = yield* textsInTerminal({ commands: [["asset", "get", ...ids, "--output", file]], env });

    expect(shown).toStrictEqual([`Saved a.bin (3 bytes) to ${file}.`]);
  }).pipe(Effect.scoped, Effect.provide(services)),
);
