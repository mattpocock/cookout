import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";
import type { FileSystem, Path } from "effect";
import type { InboxItem } from "../../../sdk/index.ts";
import { NodeSocket } from "@effect/platform-node";
import type { Reach } from "./live-delivery-seam.ts";
import type { Registration } from "./registrations.ts";
import { Secrets } from "../../../secrets/server.ts";
import type { SessionFile } from "./claude-code-sessions.ts";
import { agentInboxText } from "./agent-inbox-text.ts";
import { lookUp } from "./claude-code-sessions.ts";

type FallBackReason = "connection-refused" | "no-inbox" | "session-closed";

const PEER_PROTOCOL = 1;
const OPEN_WITHIN = "5 seconds";
const SEND_WITHIN = "20 seconds";
const FROM_NAME = "cookout-runner";
const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

function escaped(text: string): string {
  return pipe(text, Str.replaceAll("&", "&amp;"), Str.replaceAll("<", "&lt;"));
}

function contentOf(items: readonly InboxItem[]): string {
  return Arr.join(
    [
      `<cross-session-message from-name="${FROM_NAME}">`,
      escaped(agentInboxText({ items })),
      "</cross-session-message>",
    ],
    "\n",
  );
}

function lineOf(items: readonly InboxItem[]): Effect.Effect<string, never, Secrets> {
  return Effect.gen(function* inboxLine() {
    const secrets = yield* Secrets;
    const id = yield* secrets.newInboxMessageId;
    const line = {
      message: { content: contentOf(items), role: "user" },
      msgV: PEER_PROTOCOL,
      msg_id: id,
      priority: "next",
      type: "user",
    };
    return yield* Effect.orDie(encodeJson(line));
  });
}

function postLine(socket: string, line: string): Effect.Effect<void, FallBackReason> {
  const written = Effect.scoped(
    Effect.gen(function* writeOneLine() {
      const connection = yield* NodeSocket.makeNet({ openTimeout: OPEN_WITHIN, path: socket });
      yield* connection.reader;
      const writer = yield* connection.writer;
      yield* writer.write(`${line}\n`);
    }),
  );
  return Effect.mapError(Effect.timeout(written, SEND_WITHIN), (): FallBackReason => "connection-refused");
}

function postInto(socket: string, items: readonly InboxItem[]): Effect.Effect<void, FallBackReason, Secrets> {
  return Effect.flatMap(lineOf(items), (line) => postLine(socket, line));
}

function reachOfOpen(session: SessionFile): Reach {
  const socket = Option.fromUndefinedOr(session.messagingSocketPath);
  if (session.peerProtocol !== PEER_PROTOCOL || Option.isNone(socket)) {
    return { kind: "closed", reason: "no-inbox" };
  }
  return { kind: "open", post: (items) => postInto(socket.value, items) };
}

function reachOf(registration: Registration): Effect.Effect<Reach, never, FileSystem.FileSystem | Path.Path> {
  return Effect.map(lookUp(registration), ({ folder, open }) => {
    if (Option.isNone(folder)) {
      return { kind: "none" };
    }
    return Option.match(open, {
      onNone: (): Reach => ({ kind: "closed", reason: "session-closed" }),
      onSome: reachOfOpen,
    });
  });
}

export { reachOf };
