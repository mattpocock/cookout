import { Array as Arr, Effect, Predicate } from "effect";
import type { MessageId, Reply } from "../../index.ts";
import type { Storage, StorageUnavailable, StoredThread } from "../../../storage/server.ts";
import type { Identity } from "../../../identities/index.ts";
import type { Refusal } from "../../../http/index.ts";
import type { ServerText } from "../../../text/server-text.ts";
import { serverText } from "../../../http/index.ts";
import { withReactions } from "./reactions.ts";

type Fails<Value> = Effect.Effect<Value, StorageUnavailable>;

type Store = Storage["Service"];

interface Watching {
  readonly author: Identity;
  readonly replyTo?: MessageId | undefined;
  readonly seen?: MessageId | undefined;
}

interface Moving extends Watching {
  readonly storage: Store;
}

const NONE: readonly Reply[] = [];
const ONE = 1;
const CONFLICT = 409;

function newerByOthers(thread: StoredThread | undefined, upTo: MessageId, author: Identity): readonly Reply[] {
  if (Predicate.isUndefined(thread)) {
    return NONE;
  }
  return Arr.filter(thread.replies, (reply) => reply.id > upTo && reply.author.name !== author.name);
}

function laterOf(replyTo: MessageId, seen: MessageId): MessageId {
  if (seen > replyTo) {
    return seen;
  }
  return replyTo;
}

function liveThreadOf(storage: Store, replyTo: MessageId): Fails<StoredThread | undefined> {
  return Effect.flatMap(storage.findReplyTarget(replyTo), (target) => {
    if (Predicate.isUndefined(target) || target.threadDeleted) {
      return Effect.undefined;
    }
    return storage.getThread(target.thread);
  });
}

function movedSince({ author, replyTo, seen, storage }: Moving): Fails<readonly Reply[]> {
  if (author.kind !== "agent" || Predicate.isUndefined(replyTo) || Predicate.isUndefined(seen)) {
    return Effect.succeed(NONE);
  }
  return Effect.map(liveThreadOf(storage, replyTo), (thread) => newerByOthers(thread, laterOf(replyTo, seen), author));
}

function movedText(count: number): ServerText {
  if (count === ONE) {
    return serverText("server.messages.threadMovedOne");
  }
  return serverText("server.messages.threadMoved", { count });
}

function refuseIfMoved(moving: Moving): Effect.Effect<void, Refusal | StorageUnavailable> {
  return Effect.flatMap(movedSince(moving), (moved) => {
    if (!Arr.isReadonlyArrayNonEmpty(moved)) {
      return Effect.void;
    }
    return Effect.flatMap(withReactions({ shown: moved, storage: moving.storage }), (replies) =>
      Effect.fail({
        code: "thread_moved",
        details: { replies },
        messageText: movedText(replies.length),
        status: CONFLICT,
      }),
    );
  });
}

export { refuseIfMoved };
