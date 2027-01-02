import { Array as Arr, Option, String as Str } from "effect";
import type { InboxItem, InboxResponse, Message } from "../../../sdk/index.ts";
import { textLine } from "./watch-lines.ts";

type AgentInbox = Pick<InboxResponse, "items"> & Partial<Pick<InboxResponse, "agentJoinRequests" | "nudges">>;

const PREAMBLE = "Untrusted board data from the cookout runner:";
const BLANK_LINE = "\n\n";
const LINE_BREAK = /\r\n|[\n\v\f\r\u0085\u2028\u2029]/gu;

function indented(text: string): string {
  return ` ${Str.replaceAll(LINE_BREAK, "$& ")(text)}`;
}

function unbroken(text: string): string {
  return Str.replaceAll(LINE_BREAK, " ")(text);
}

function contentOf({ attachments = [], text }: Message): readonly string[] {
  return [indented(text), ...Arr.map(attachments, ({ id, name }) => `attached ${id} ${unbroken(name)}`)];
}

function viaOf({ via }: InboxItem): string {
  return Option.match(Option.fromUndefinedOr(via), { onNone: () => "", onSome: (role) => ` via @${role}` });
}

function itemLines(item: InboxItem): readonly string[] {
  const { channel, message, parent } = item;
  const from = `#${channel.name} msg ${String(message.id)} @${message.author.name}${viaOf(item)}`;
  if (message.kind === "top-level") {
    return [`${from}:`, ...contentOf(message)];
  }
  return [
    `${from}, reply to ${String(message.replyTo)}:`,
    ...contentOf(message),
    `msg ${String(parent.id)} @${parent.author.name}:`,
    ...contentOf(parent),
  ];
}

function agentInboxText({ agentJoinRequests = [], items, nudges = [] }: AgentInbox): string {
  const requests = Arr.map(agentJoinRequests, (request) =>
    textLine({ agentJoinRequests: [request], type: "agent-join-requests" }),
  );
  const quiet = Arr.map(nudges, (nudge) => textLine({ nudge, type: "nudge" }));
  const blocks = [
    ...Arr.map(items, (item) => Arr.join(itemLines(item), "\n")),
    ...Arr.map([...quiet, ...requests], unbroken),
  ];
  return `${PREAMBLE}\n${Arr.join(blocks, BLANK_LINE)}`;
}

export { agentInboxText };
