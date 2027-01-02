import { Effect, FileSystem, Layer, Path, Stdio, Stream } from "effect";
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
import { TestClock } from "effect/testing";
import { avatarPng } from "../../../testing/index.ts";

const TIME = String.raw`\d{4}-\d{2}-\d{2} \d{2}:\d{2} [+-]\d{2}:\d{2}`;
const FIRE_URL = "https://routines.example.com/fire";

const services = Layer.merge(testCookout(), commandLineServices);

const adminEnv = Effect.map(TestCookout, ({ adminSession, url }) => ({
  COOKOUT_TOKEN: adminSession,
  COOKOUT_URL: url,
}));

function matching(pattern: string): unknown {
  return expect.stringMatching(new RegExp(`^${pattern}$`, "u"));
}

it.effect("creating a person prints their login link, and creating an agent its owner, in a terminal", () =>
  Effect.gen(function* createEach() {
    const env = yield* adminEnv;
    const shown = yield* textsInTerminal({
      commands: [
        ["identity", "create", "ada", "--kind", "human"],
        ["identity", "create", "scout", "--kind", "agent", "--display-name", "Scout", "--owner", "ada"],
      ],
      env,
    });

    expect(shown).toStrictEqual([
      matching(String.raw`Created @ada \(human\)\.\nLogin link, until ${TIME}: http\S+/#/login-link/\S+`),
      "Created @scout (agent, owned by ada).",
    ]);
  }).pipe(Effect.provide(services)),
);

const identitiesOfEachKind = Effect.gen(function* makeIdentities() {
  const { client, createIdentity } = yield* TestCookout;
  yield* createIdentity("ada", { kind: "human" });
  yield* createIdentity("scout", { owner: "ada" });
  const url = "https://hooks.example.com/x";
  const calls: readonly (() => Promise<unknown>)[] = [
    () => client.setDescription("scout", "Runs the build"),
    () => client.addCommand({ name: "deploy", schema: {}, url }),
    () => client.createRole({ name: "builders" }),
    () => client.addRoleMember("builders", "deploy"),
    () => client.deactivateIdentity("scout"),
  ];
  yield* Effect.forEach(calls, (call) => answer(call), { concurrency: 1, discard: true });
  return yield* adminEnv;
});

it.effect("identity list prints a table of each identity's kind, presence and description in a terminal", () =>
  Effect.gen(function* listEach() {
    const env = yield* identitiesOfEachKind;
    const shown = yield* textsInTerminal({
      commands: [
        ["identity", "list"],
        ["identity", "list", "--deactivated"],
      ],
      env,
    });

    expect(shown).toStrictEqual([
      expect.stringMatching(/^NAME +DISPLAY NAME +KIND +PRESENCE +DESCRIPTION\n@ada +human +offline\n(?!.*@scout)/su),
      expect.stringMatching(/^@scout +.*agent, owned by ada +deactivated +Runs the build$/mu),
    ]);
  }).pipe(Effect.provide(services)),
);

it.effect("identity get prints an identity's description, presence, handles and roles in a terminal", () =>
  Effect.gen(function* getEach() {
    const env = yield* identitiesOfEachKind;
    const shown = yield* textsInTerminal({
      commands: [
        ["identity", "get", "scout"],
        ["identity", "get", "deploy"],
      ],
      env,
    });

    expect(shown).toStrictEqual([
      expect.stringMatching(/^Description: +Runs the build\nPresence: +deactivated\nCreated: /mu),
      expect.stringMatching(/^Handles: +\/deploy\nRoles: +@builders\n/mu),
    ]);
  }).pipe(Effect.provide(services)),
);

it.effect("identity list says when an identity was last seen, or that it is online", () =>
  Effect.gen(function* seenOrOnline() {
    const cookout = yield* TestCookout;
    const ada = yield* cookout.createIdentity("ada", { kind: "human" });
    const env = yield* adminEnv;
    yield* runCookout({ args: ["watch", "--timeout", "0"], env: { ...env, COOKOUT_TOKEN: ada.token } });
    yield* cookout.liveConnectionsClosed("ada");
    const [online] = yield* textsInTerminal({ commands: [["identity", "list"]], env });
    yield* TestClock.adjust("5 minutes");
    const [shown] = yield* textsInTerminal({ commands: [["identity", "list"]], env });

    expect(online).toMatch(/^@ada +human +online$/mu);
    expect(shown).toMatch(new RegExp(`^@ada .*offline, last seen ${TIME}$`, "mu"));
  }).pipe(Effect.scoped, Effect.provide(services)),
);

it.effect("each change to an identity prints one line in a terminal saying what it is now", () =>
  Effect.gen(function* changeEach() {
    const cookout = yield* TestCookout;
    yield* cookout.createIdentity("ada", { kind: "human" });
    yield* cookout.createIdentity("bob", { kind: "human" });
    const env = yield* adminEnv;
    yield* textsInTerminal({
      commands: [["identity", "create", "scout", "--kind", "agent", "--display-name", "Scout"]],
      env,
    });
    const shown = yield* textsInTerminal({
      commands: [
        ["identity", "admin", "ada"],
        ["identity", "admin", "ada", "--remove"],
        ["identity", "display-name", "ada", "Ada Lovelace"],
        ["identity", "display-name", "ada", "--clear"],
        ["identity", "describe", "scout", "Runs the build"],
        ["identity", "describe", "scout", "--clear"],
        ["identity", "offline-alerts", "scout", "--off"],
        ["identity", "offline-alerts", "scout"],
        ["identity", "no-reply", "scout"],
        ["identity", "no-reply", "scout", "--remove"],
        ["identity", "transfer", "scout", "--owner", "bob"],
        ["identity", "deactivate", "scout"],
        ["identity", "reactivate", "scout"],
        ["identity", "delete", "scout"],
      ],
      env,
    });

    expect(shown).toStrictEqual([
      "@ada is an admin now.",
      "@ada is no longer an admin.",
      "@ada is shown as Ada Lovelace.",
      "@ada has no display name now.",
      "@scout is described as: Runs the build",
      "@scout has no description now.",
      "Offline alerts for @scout are off.",
      "Offline alerts for @scout are on.",
      "@scout is a no-reply agent now: it only posts.",
      "@scout reads its mentions again.",
      "@scout is owned by @bob now.",
      "Deactivated @scout.",
      "Reactivated @scout.",
      "Deleted @scout.",
    ]);
  }).pipe(Effect.provide(services)),
);

it.effect("a trigger URL prints with its headers' names in a terminal, and no trigger URL says so", () =>
  Effect.gen(function* triggerFields() {
    const cookout = yield* TestCookout;
    const matt = yield* cookout.createIdentity("matt", { kind: "human" });
    yield* cookout.createIdentity("triage", { owner: "matt" });
    const env = { COOKOUT_TOKEN: matt.token, COOKOUT_URL: cookout.url };
    const stdin = Stdio.layerTest({ stdin: Stream.make(new TextEncoder().encode("routine-secret")) });
    const set = ["identity", "trigger", "set", "triage", FIRE_URL, "--header", "x-one: 1", "--header", "x-two: 2"];
    const shown = yield* textsInTerminal({
      commands: [set, ["identity", "trigger", "get", "triage"], ["identity", "trigger", "clear", "triage"]],
      env,
    }).pipe(Effect.provide(stdin));
    const fields = `Trigger URL: ${FIRE_URL}\nHeaders:     x-one, x-two`;

    expect(shown).toStrictEqual([fields, fields, "No trigger URL."]);
  }).pipe(Effect.provide(services)),
);

it.effect("avatar set prints one line in a terminal naming whose it is", () =>
  Effect.gen(function* avatarLine() {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const folder = yield* freshStateFolder;
    const file = path.join(folder, "me.png");
    yield* Effect.orDie(fs.writeFile(file, avatarPng()));
    const env = yield* adminEnv;
    const shown = yield* textsInTerminal({ commands: [["avatar", "set", file]], env });

    expect(shown).toStrictEqual(["Set the avatar of @admin."]);
  }).pipe(Effect.scoped, Effect.provide(services)),
);
