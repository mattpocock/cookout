import { Effect, Option } from "effect";
import { echoed, serverText } from "../../../http/index.ts";
import type { Refusal } from "../../../http/index.ts";
import type { Refused } from "./timing.ts";
import type { ScheduledMessageId } from "../../index.ts";
import { isScheduledMessageId } from "../../index.ts";

const BAD_REQUEST = 400;
const NOT_FOUND = 404;
const CONFLICT = 409;

const timingRefusals: Readonly<Record<Refused, Refusal>> = {
  at_in_past: { code: "at_in_past", messageText: serverText("server.scheduledMessages.atInPast"), status: BAD_REQUEST },
  at_invalid: {
    code: "invalid_request",
    messageText: serverText("server.scheduledMessages.atInvalid"),
    status: BAD_REQUEST,
  },
  cron_invalid: {
    code: "cron_invalid",
    messageText: serverText("server.scheduledMessages.cronInvalid"),
    status: BAD_REQUEST,
  },
  cron_never_runs: {
    code: "cron_never_runs",
    messageText: serverText("server.scheduledMessages.cronNeverRuns"),
    status: BAD_REQUEST,
  },
  cron_or_at: {
    code: "cron_or_at",
    messageText: serverText("server.scheduledMessages.cronOrAt"),
    status: BAD_REQUEST,
  },
  cron_too_frequent: {
    code: "cron_too_frequent",
    messageText: serverText("server.scheduledMessages.cronTooFrequent"),
    status: BAD_REQUEST,
  },
  time_zone_invalid: {
    code: "time_zone_invalid",
    messageText: serverText("server.scheduledMessages.timeZoneInvalid"),
    status: BAD_REQUEST,
  },
};

function timingRefusal(refused: Refused): Refusal {
  return timingRefusals[refused];
}

function scheduledMessageNotFound(raw: string): Refusal {
  return {
    code: "scheduled_message_not_found",
    messageText: serverText("server.scheduledMessages.scheduledMessageNotFound", { asked: echoed(raw) }),
    status: NOT_FOUND,
  };
}

const creatorDeactivated: Refusal = {
  code: "creator_deactivated",
  messageText: serverText("server.scheduledMessages.creatorDeactivated"),
  status: CONFLICT,
};

function scheduledMessageIdOf(raw: string): Effect.Effect<ScheduledMessageId, Refusal> {
  const id = Option.liftPredicate(Number(raw), isScheduledMessageId);
  return Effect.mapError(Effect.fromOption(id), () => scheduledMessageNotFound(raw));
}

export { creatorDeactivated, scheduledMessageIdOf, scheduledMessageNotFound, timingRefusal };
