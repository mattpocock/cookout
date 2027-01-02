import { Argument, Command } from "effect/cli";
import { isDeactivationOfferId, isNudgeId } from "../../../inbox/index.ts";
import type { NudgeResponse } from "../../../inbox/index.ts";
import { Option } from "effect";
import { answer } from "./output.ts";

const nudgeIdArgument = Argument.Int("nudge-id").pipe(
  Argument.filterMap(
    (value) => Option.liftPredicate(value, isNudgeId),
    (value) => `${String(value)} is not a nudge ID.`,
  ),
);

function nudgeChanged(done: string): (changed: NudgeResponse) => string {
  return ({ nudge: { channel, id, parent } }) =>
    `${done} nudge ${String(id)} about thread ${String(parent.id)} in #${channel.name}.`;
}

const snoozeCommand = Command.make("snooze", { id: nudgeIdArgument }, ({ id }) =>
  answer({ call: (client) => client.snoozeNudge(id), text: nudgeChanged("Snoozed") }),
).pipe(
  Command.withDescription(
    "Snooze one of your nudges: it turns read, and its thread's quiet spell restarts now, so the next nudge is a " +
      "first one 3 days on, unless someone posts in it first. Prints the nudge, now read.",
  ),
);

const readCommand = Command.make("read", { id: nudgeIdArgument }, ({ id }) =>
  answer({ call: (client) => client.markNudgeRead(id), text: nudgeChanged("Read") }),
).pipe(
  Command.withDescription(
    "Mark one of your nudges read: it leaves your inbox, and unlike a snooze its thread's quiet spell doesn't " +
      "restart. Prints the nudge, now read.",
  ),
);

const nudgeCommand = Command.make("nudge").pipe(
  Command.withDescription("Act on a nudge in your inbox."),
  Command.withSubcommands([readCommand, snoozeCommand]),
);

const offerIdArgument = Argument.Int("deactivation-offer-id").pipe(
  Argument.filterMap(
    (value) => Option.liftPredicate(value, isDeactivationOfferId),
    (value) => `${String(value)} is not a deactivation offer ID.`,
  ),
);

const keepCommand = Command.make("keep", { id: offerIdArgument }, ({ id }) =>
  answer({
    call: (client) => client.keepDeactivationOffer(id),
    text: ({ deactivationOffer }) => `Kept @${deactivationOffer.identity.name}.`,
  }),
).pipe(
  Command.withDescription(
    "Answer Keep on an offer to deactivate a quiet agent: it leaves the inbox of everyone it went to, and the next comes 30 days later if the agent stays quiet. To deactivate instead, run cookout identity deactivate.",
  ),
);

export { keepCommand, nudgeCommand };
