import { Array as Arr, Option } from "effect";
import type {
  ListScheduledMessagesResponse,
  ScheduledMessage,
  ScheduledMessageResponse,
} from "../../../scheduled-messages/index.ts";
import { fields, oneLine, shown, table, timeText } from "./text-shapes.ts";

type Run = NonNullable<ScheduledMessage["lastRun"]>;

function timingText({ at, cron = "", timeZone }: ScheduledMessage): string {
  return Option.match(Option.fromUndefinedOr(at), {
    onNone: () => `${cron} (${timeZone})`,
    onSome: (once) => `once at ${timeText(once)}`,
  });
}

function statusText({ pausedBecause, status }: ScheduledMessage): string {
  return Option.match(Option.fromUndefinedOr(pausedBecause), {
    onNone: () => status,
    onSome: () => `${status}, as its creator is deactivated`,
  });
}

function nextRunsText({ nextRuns }: ScheduledMessage): Option.Option<string> {
  return Option.map(Option.liftPredicate(nextRuns, Arr.isReadonlyArrayNonEmpty), (runs) =>
    Arr.join(Arr.map(runs, timeText), ", "),
  );
}

function lastRunText({ due, messageId, outcome }: Run): string {
  const posted = Option.match(Option.fromUndefinedOr(messageId), {
    onNone: () => "",
    onSome: (id) => ` msg ${String(id)}`,
  });
  return `${timeText(due)}, ${outcome}${posted}`;
}

function schedulesText({ scheduledMessages }: ListScheduledMessagesResponse): string {
  return table<ScheduledMessage>({
    columns: [
      { cell: ({ id }) => String(id), header: "ID" },
      { cell: ({ channel }) => `#${channel}`, header: "CHANNEL" },
      { cell: ({ creator }) => `@${creator.name}`, header: "CREATOR" },
      { cell: timingText, header: "TIMING" },
      { cell: statusText, header: "STATUS" },
      { cell: ({ text }) => oneLine(text), header: "TEXT" },
    ],
    empty: "No Scheduled messages.",
    rows: scheduledMessages,
  });
}

function scheduleText({ scheduledMessage }: ScheduledMessageResponse): string {
  return fields([
    ["Scheduled message", shown(String(scheduledMessage.id))],
    ["Channel", shown(`#${scheduledMessage.channel}`)],
    ["Creator", shown(`@${scheduledMessage.creator.name}`)],
    ["Timing", shown(timingText(scheduledMessage))],
    ["Status", shown(statusText(scheduledMessage))],
    ["Next runs", nextRunsText(scheduledMessage)],
    ["Last run", Option.map(Option.fromUndefinedOr(scheduledMessage.lastRun), lastRunText)],
    ["Text", shown(scheduledMessage.text)],
  ]);
}

function scheduleChanged(done: string): (changed: ScheduledMessageResponse) => string {
  return ({ scheduledMessage }) => {
    const next = Option.match(nextRunsText(scheduledMessage), {
      onNone: () => "",
      onSome: (runs) => ` Next: ${runs}.`,
    });
    return `${done} Scheduled message ${String(scheduledMessage.id)} in #${scheduledMessage.channel}.${next}`;
  };
}

export { scheduleChanged, scheduleText, schedulesText };
