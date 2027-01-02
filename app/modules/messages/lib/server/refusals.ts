import { Effect, Predicate } from "effect";
import { echoed, serverText } from "../../../http/index.ts";
import { isMessageId, reactionNames } from "../../index.ts";
import type { MessageId } from "../../index.ts";
import type { Refusal } from "../../../http/index.ts";

interface MisplacedReply {
  readonly channel: string;
  readonly replyTo?: MessageId;
}

interface ReplyReading {
  readonly replyTo?: MessageId | undefined;
  readonly seen?: MessageId | undefined;
}

const BAD_REQUEST = 400;
const FORBIDDEN = 403;
const NOT_FOUND = 404;
const CONFLICT = 409;

function messageNotFound(asked: string): Refusal {
  return {
    code: "message_not_found",
    messageText: serverText("server.messages.messageNotFound", { asked: echoed(asked) }),
    status: NOT_FOUND,
  };
}

function threadIdOf(asked: string): Effect.Effect<MessageId, Refusal> {
  const id = Number(asked);
  if (isMessageId(id)) {
    return Effect.succeed(id);
  }
  return Effect.fail(messageNotFound(asked));
}

function replyInOtherChannel({ channel, replyTo }: MisplacedReply): Refusal {
  return {
    code: "reply_in_other_channel",
    messageText: serverText("server.messages.replyInOtherChannel", { channel, replyTo: String(replyTo) }),
    status: BAD_REQUEST,
  };
}

const [one = "", other = ""] = reactionNames;

function reactionNotFound(asked: string): Refusal {
  return {
    code: "reaction_not_found",
    messageText: serverText("server.messages.reactionNotFound", { asked: echoed(asked), one, other }),
    status: NOT_FOUND,
  };
}

function threadDeleted({ replyTo, seen }: ReplyReading): Refusal {
  if (Predicate.isNotUndefined(replyTo) && Predicate.isNotUndefined(seen) && seen > replyTo) {
    return {
      code: "thread_deleted",
      messageText: serverText("server.messages.threadDeletedSinceRead"),
      status: CONFLICT,
    };
  }
  return { code: "thread_deleted", messageText: serverText("server.messages.threadDeleted"), status: CONFLICT };
}

const replyOutsideWebhookCommandThread: Refusal = {
  code: "outside_command_thread",
  messageText: serverText("server.messages.replyOutsideWebhookCommandThread"),
  status: FORBIDDEN,
};

const closeWithoutReplyTo: Refusal = {
  code: "invalid_request",
  messageText: serverText("server.messages.closeWithoutReplyTo"),
  status: BAD_REQUEST,
};

const titleOnReply: Refusal = {
  code: "invalid_request",
  messageText: serverText("server.messages.titleOnReply"),
  status: BAD_REQUEST,
};

const seenWithoutReplyTo: Refusal = {
  code: "invalid_request",
  messageText: serverText("server.messages.seenWithoutReplyTo"),
  status: BAD_REQUEST,
};

const runMoved: Refusal = {
  code: "scheduled_message_not_found",
  messageText: serverText("server.messages.runMoved"),
  status: 409,
};

const notOwnMessage: Refusal = {
  code: "not_owner",
  messageText: serverText("server.messages.notOwnMessage"),
  status: FORBIDDEN,
};

const closeWithWebhookCommandToken: Refusal = {
  code: "outside_command_thread",
  messageText: serverText("server.messages.closeWithWebhookCommandToken"),
  status: FORBIDDEN,
};

export type { Refusal } from "../../../http/index.ts";
export {
  closeWithWebhookCommandToken,
  closeWithoutReplyTo,
  messageNotFound,
  notOwnMessage,
  reactionNotFound,
  replyInOtherChannel,
  replyOutsideWebhookCommandThread,
  runMoved,
  seenWithoutReplyTo,
  threadDeleted,
  threadIdOf,
  titleOnReply,
};
