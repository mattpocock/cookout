import { commandLineServices, serverAnsweringPaths, textsInTerminal } from "../../../testing/server.ts";
import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

const AT = "2026-01-01T00:00:00.000Z";
const FIRE_URL = "https://routines.example.com/fire";
const OK = 200;
const TIME = String.raw`\d{4}-\d{2}-\d{2} \d{2}:\d{2} [+-]\d{2}:\d{2}`;

function called(lastResult: object): { readonly body: object; readonly status: number } {
  return { body: { trigger: { lastResult: { at: AT, ...lastResult }, url: FIRE_URL } }, status: OK };
}

function lastCall(outcome: string): unknown {
  return expect.stringMatching(new RegExp(`^Trigger URL: ${FIRE_URL}\nLast call: {3}${TIME}, ${outcome}$`, "u"));
}

it.effect("identity trigger get says how the last call went in a terminal", () =>
  Effect.gen(function* lastCalls() {
    const url = yield* serverAnsweringPaths({
      "/v1/identities/failed/trigger": called({ error: "No routine.", ok: false, status: 404 }),
      "/v1/identities/live/trigger": called({ ok: true, skipped: "agent_session_live" }),
      "/v1/identities/reached/trigger": called({ ok: true, status: 200 }),
    });
    const shown = yield* textsInTerminal({
      commands: [
        ["identity", "trigger", "get", "reached"],
        ["identity", "trigger", "get", "failed"],
        ["identity", "trigger", "get", "live"],
      ],
      env: { COOKOUT_TOKEN: "cookout_any", COOKOUT_URL: url },
    });

    expect(shown).toStrictEqual([
      lastCall("succeeded, HTTP 200"),
      lastCall(String.raw`failed, HTTP 404, No routine\.`),
      lastCall("skipped, agent_session_live"),
    ]);
  }).pipe(Effect.scoped, Effect.provide(commandLineServices)),
);

it.effect("schedule get says why a Scheduled message is paused and how its last run went in a terminal", () =>
  Effect.gen(function* pausedSchedule() {
    const scheduledMessage = {
      channel: "plans",
      createdAt: AT,
      creator: { name: "scout", owner: "ada" },
      cron: "0 9 * * 1",
      id: 1,
      lastRun: { due: AT, messageId: 7, outcome: "posted" },
      nextRuns: [],
      pausedBecause: "creator_deactivated",
      status: "paused",
      text: "Standup",
      timeZone: "Europe/London",
      updatedAt: AT,
    };
    const { lastRun, ...rest } = scheduledMessage;
    const skipped = { ...rest, id: 2, lastRun: { due: lastRun.due, outcome: "skipped" } };
    const url = yield* serverAnsweringPaths({
      "/v1/scheduled-messages/1": { body: { scheduledMessage }, status: OK },
      "/v1/scheduled-messages/2": { body: { scheduledMessage: skipped }, status: OK },
    });
    const shown = yield* textsInTerminal({
      commands: [
        ["schedule", "get", "1"],
        ["schedule", "get", "2"],
      ],
      env: { COOKOUT_TOKEN: "cookout_any", COOKOUT_URL: url },
    });
    const status = "Status: +paused, as its creator is deactivated";

    expect(shown).toStrictEqual([
      expect.stringMatching(new RegExp(`\n${status}\nLast run: +${TIME}, posted msg 7\nText: +Standup$`, "u")),
      expect.stringMatching(new RegExp(`\n${status}\nLast run: +${TIME}, skipped\nText: +Standup$`, "u")),
    ]);
  }).pipe(Effect.scoped, Effect.provide(commandLineServices)),
);

it.effect(
  "a built-in command lists as built in, and a key that ended more than itself counts them, in a terminal",
  () =>
    Effect.gen(function* builtInAndCounted() {
      const command = { builtIn: true, createdAt: AT, handler: "schedule", name: "schedule", schema: {} };
      const url = yield* serverAnsweringPaths({
        "/v1/commands": { body: { commands: [command] }, status: OK },
        "/v1/identities/scout/agent-keys/0123456789abcdef": { body: { ended: 2 }, status: OK },
      });
      const shown = yield* textsInTerminal({
        commands: [
          ["command", "list"],
          ["agent-key", "revoke", "scout", "0123456789abcdef"],
        ],
        env: { COOKOUT_TOKEN: "cookout_any", COOKOUT_URL: url },
      });

      expect(shown).toStrictEqual([
        expect.stringMatching(/\n\/schedule +built in +@schedule$/u),
        "Revoked the key: ended 2 credentials, the key's own included.",
      ]);
    }).pipe(Effect.scoped, Effect.provide(commandLineServices)),
);
