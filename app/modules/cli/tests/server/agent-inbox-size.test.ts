import { Effect, Option, Schema } from "effect";
import { expect, it } from "@effect/vitest";
import { agentInboxText } from "../../server.ts";
import { inboxResponseSchemas } from "../../../inbox/server.ts";

const BASELINE_TOKENS = 228.25;
const BYTES_PER_TOKEN = 4;

const TIME = "2027-01-02T09:30:00.000Z";
const matt = { name: "matt" };
const cookout = { name: "cookout", owner: "matt" };
const channel = { createdAt: TIME, description: "Building the cookout", name: "cookout" };

const mention = {
  author: matt,
  channel: "cookout",
  createdAt: TIME,
  id: 16_901,
  kind: "top-level",
  latestReplyAt: null,
  latestReplyId: null,
  mentions: ["larch"],
  repliers: [],
  replyCount: 0,
  text: "@larch can you check why the café menu shows “naïve” as mojibake? 日本語のメッセージも確認してください 🔥",
};

const longThread = {
  author: cookout,
  channel: "cookout",
  createdAt: TIME,
  harness: "claude-code",
  id: 16_841,
  kind: "top-level",
  latestReplyAt: TIME,
  latestReplyId: 16_902,
  mentions: ["larch"],
  repliers: [matt, { name: "larch", owner: "matt" }, cookout, { name: "birch", owner: "matt" }],
  replyCount: 42,
  text:
    "Ticket #1402 for @larch: the runner sends woken agents a compact inbox, with a size baseline test.\n\n" +
    "Work it on a branch from the newest v1 and open a pull request.\nThere's no review step, so it lands when green.",
  title: "Compact inbox for woken agents",
  titleSetAt: TIME,
  titleSetBy: "cookout",
};

const reply = {
  author: matt,
  channel: "cookout",
  createdAt: TIME,
  id: 16_902,
  kind: "reply",
  mentions: ["larch"],
  replyTo: 16_841,
  text: "@larch two things:\n\n- keep `cookout inbox` as it is\n- put the before & after numbers in the PR",
};

const quietThread = { ...mention, id: 16_700, mentions: [], text: "Shall we rename the deploy job?" };

const larch = { createdAt: TIME, displayName: "Larch", kind: "agent", name: "larch", owner: "matt" };

const inbox = {
  agentJoinRequests: [
    {
      agent: { ...larch, broughtInBy: "larch", displayName: "Birch", name: "birch" },
      createdAt: TIME,
      expiresAt: "2027-01-02T09:40:00.000Z",
      host: "build-box",
      text: "@birch asks to join from build-box.",
      userCode: "WDJB-MJHT",
    },
  ],
  alerts: [],
  deactivatedQuietAgents: [],
  deactivationOffers: [],
  items: [
    { channel, message: mention, parent: mention, reasons: ["mention"] },
    { channel, message: reply, parent: longThread, reasons: ["followed-thread", "mention"] },
  ],
  nudges: [
    {
      channel,
      id: 31,
      kind: "first",
      parent: quietThread,
      raisedAt: TIME,
      text: "Quiet for 3 days: close it, or follow up?",
    },
  ],
};

function estimatedTokens(text: string): number {
  return new TextEncoder().encode(text).length / BYTES_PER_TOKEN;
}

const isInbox = Schema.is(inboxResponseSchemas.InboxResponse);
const sent = Effect.map(Effect.fromOption(Option.liftPredicate(inbox, isInbox)), agentInboxText);

it.effect("what the runner sends an agent for a fixed inbox stays at its baseline size", () =>
  Effect.gen(function* atBaseline() {
    const size = yield* Effect.map(sent, estimatedTokens);

    expect(
      size,
      "The runner sends agents more than it did. Make the text smaller, or raise BASELINE_TOKENS on purpose and say why",
    ).toBeLessThanOrEqual(BASELINE_TOKENS);
    expect(size, `The runner sends agents less than it did. Lower BASELINE_TOKENS to ${String(size)}`).toBe(
      BASELINE_TOKENS,
    );
  }),
);

it.effect("a nudge and an agent join request are one line each, with what the agent needs to act", () =>
  Effect.gen(function* oneLineEach() {
    const text = yield* sent;

    expect(text).toMatch(/\n#cookout thread:16700 Quiet for 3 days: close it, or follow up\? \(nudge 31\)\n/u);
    expect(text).toMatch(/\n@birch asks to join from build-box\. Run cookout approve-join WDJB-MJHT [^\n]+$/u);
  }),
);
