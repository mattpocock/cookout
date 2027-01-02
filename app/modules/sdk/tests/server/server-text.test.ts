import { Array as Arr, Effect, Option, Predicate } from "effect";
import type { JsonSchema, JsonValue, SchemaProblem } from "../../index.ts";
import { TestCookout, answer, refusal, testCookout } from "../../../testing/server.ts";
import { expect, it } from "@effect/vitest";
import { englishOf } from "../../../text/server-text.ts";
import { request } from "../../../http/client.ts";
import { sessionPath } from "../../../identities/index.ts";

const FIREFOX_MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14.5; rv:132.0) Gecko/20100101 Firefox/132.0";

it.effect("a refusal says why as a key and values beside its English", () =>
  Effect.gen(function* refusedWithKey() {
    const cookout = yield* TestCookout;
    const refused = yield* refusal(() => cookout.client.listMessages("no-such"));

    expect(refused).toMatchObject({
      code: "channel_not_found",
      message: "There is no channel named no-such.",
      messageText: { key: "server.channels.missingChannel", values: { name: "no-such" } },
    });
  }).pipe(Effect.provide(testCookout())),
);

it.effect("a schema rule's message comes with its key", () =>
  Effect.gen(function* brokenRule() {
    const cookout = yield* TestCookout;
    yield* answer(() => cookout.client.createChannel({ name: "grill" }));
    const title = `two\nlines`;
    const refused = yield* refusal(() => cookout.client.createMessage({ channel: "grill", text: "hi", title }));

    expect(refused).toMatchObject({
      schemaProblems: [
        {
          message: "Keep the title on one line.",
          messageText: { key: "server.messages.titleOneLine", values: {} },
          path: ["title"],
        },
      ],
    });
  }).pipe(Effect.provide(testCookout())),
);

const NONE = 0;
const ONE = 1;
const TWO = 2;
const THREE = 3;
const FIVE = 5;

const BROKEN: readonly (readonly [JsonSchema, JsonValue])[] = [
  [{ type: "string" }, ONE],
  [{ type: ["string", "null"] }, ONE],
  [{ required: ["branch"] }, {}],
  [{ additionalProperties: false }, { extra: ONE }],
  [{ enum: ["a", "b"] }, "c"],
  [{ const: "a" }, "b"],
  [{ minLength: THREE }, "ab"],
  [{ maxLength: ONE }, "ab"],
  [{ minItems: ONE }, []],
  [{ maxItems: ONE }, ["a", "b"]],
  [{ minProperties: ONE }, {}],
  [{ maxProperties: NONE }, { extra: ONE }],
  [{ minimum: FIVE }, ONE],
  [{ exclusiveMaximum: FIVE }, FIVE],
  [{ multipleOf: TWO }, THREE],
  [{ pattern: "^v" }, "main"],
  [{ format: "email" }, "ada"],
  [{ uniqueItems: true }, ["a", "a"]],
  [{ anyOf: [{ const: ONE }] }, TWO],
  [{ oneOf: [{ const: ONE }] }, TWO],
  [{ not: { const: ONE } }, ONE],
  [{ propertyNames: { maxLength: ONE } }, { long: ONE }],
];

function englishIn({ messageText }: SchemaProblem): string {
  return Option.match(Option.fromUndefinedOr(messageText), { onNone: () => "no key", onSome: englishOf });
}

it.effect.each(BROKEN)(
  "what breaks the schema %j says in its key's English what it says in English",
  ([schema, data]) =>
    Effect.gen(function* brokenData() {
      const cookout = yield* TestCookout;
      yield* answer(() => cookout.client.createChannel({ name: "grill" }));
      yield* answer(() => cookout.client.addCommand({ name: "deploy", schema, url: cookout.webhook.url }));
      const { schemaProblems } = yield* refusal(() => cookout.client.callCommand("deploy", { channel: "grill", data }));

      expect(schemaProblems.length).toBeGreaterThan(NONE);
      expect(Arr.map(schemaProblems, englishIn)).toStrictEqual(Arr.map(schemaProblems, ({ message }) => message));
    }).pipe(Effect.provide(testCookout())),
);

it.effect("a browser's session and its login alert name the device as a key and values", () =>
  Effect.gen(function* namedDevice() {
    const cookout = yield* TestCookout;
    const grace = yield* cookout.createIdentity("grace", { kind: "human" });
    yield* answer(() =>
      request({
        baseUrl: cookout.url,
        headers: { authorization: `Bearer ${grace.token}`, "user-agent": FIREFOX_MAC },
        method: "POST",
        path: sessionPath,
      }),
    );
    const { sessions } = yield* answer(() => grace.client.listSessions());
    const { alerts } = yield* answer(() => grace.client.inbox());
    const logins = Arr.filter(alerts, Predicate.hasProperty("login"));
    const named = {
      where: "Firefox on macOS",
      whereText: { key: "server.device.browserOn", values: { browser: "Firefox", system: "macOS" } },
    };

    expect(sessions).toContainEqual(expect.objectContaining(named));
    expect(Arr.map(logins, ({ login }) => login)).toContainEqual(expect.objectContaining(named));
  }).pipe(Effect.provide(testCookout())),
);
