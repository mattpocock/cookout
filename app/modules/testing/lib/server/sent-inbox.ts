import { Array as Arr, Option, Predicate, String as Str } from "effect";
import type { MessageId } from "../../../messages/index.ts";
import { isMessageId } from "../../../messages/index.ts";

interface SentMessage {
  readonly author: { readonly name: string };
  readonly id: MessageId;
  readonly text: string;
}

interface SentItem {
  readonly channel: { readonly name: string };
  readonly message: SentMessage;
  readonly parent?: SentMessage;
  readonly via?: string;
}

interface SentInbox {
  readonly items: readonly SentItem[];
}

interface Block {
  readonly heading: string;
  readonly text: string;
}

type Groups = Readonly<Record<string, string | undefined>>;

interface Found {
  readonly groups?: Groups | undefined;
}

const AT_LEFT_EDGE = /\n\n?(?=\S)/u;
const LAST_LINE_BREAK = /\n$/u;
const INDENT = /(?<lineBreak>\r\n|[\n\v\f\r\u0085\u2028\u2029]) /gu;
const ITEM = /^#(?<channel>\S+) msg (?<id>\d+) @(?<author>[^\s:,]+)(?: via @(?<via>[^\s:,]+))?(?:, reply to \d+)?:$/u;
const PARENT = /^msg (?<id>\d+) @(?<author>[^\s:,]+):$/u;

function blockOf(lines: string): Block {
  const [heading, ...text] = Str.split("\n ")(lines);
  return { heading, text: Str.replaceAll(INDENT, "$<lineBreak>")(Arr.join(text, "\n ")) };
}

function groupsOf(pattern: Readonly<Pick<RegExp, "exec">>, heading: string): Option.Option<Groups> {
  const found = Option.fromNullishOr(pattern.exec(heading));
  return Option.flatMap(found, ({ groups }: Found) => Option.fromUndefinedOr(groups));
}

function messageOf({ author = "", id }: Groups, text: string): Option.Option<SentMessage> {
  return Option.map(Option.liftPredicate(Number(id), isMessageId), (messageId) => ({
    author: { name: author },
    id: messageId,
    text,
  }));
}

function itemOf({ heading, text }: Block): Option.Option<SentItem> {
  return Option.flatMap(groupsOf(ITEM, heading), (groups) => {
    const { channel = "", via } = groups;
    return Option.map(messageOf(groups, text), (message) => ({
      channel: { name: channel },
      message,
      ...(Predicate.isNotUndefined(via) && { via }),
    }));
  });
}

function parentOf({ heading, text }: Block): Option.Option<SentMessage> {
  return Option.flatMap(groupsOf(PARENT, heading), (groups) => messageOf(groups, text));
}

function withBlock(items: readonly SentItem[], block: Block): readonly SentItem[] {
  const parent = parentOf(block);
  if (Option.isSome(parent) && Arr.isReadonlyArrayNonEmpty(items)) {
    return Arr.modifyLastNonEmpty(items, (replied) => ({ ...replied, parent: parent.value }));
  }
  return [...items, ...Option.toArray(itemOf(block))];
}

function sentInbox(text: string): SentInbox {
  const blocks = Arr.map(Str.split(AT_LEFT_EDGE)(Str.replace(LAST_LINE_BREAK, "")(text)), blockOf);
  return { items: Arr.reduce(blocks, Arr.empty<SentItem>(), withBlock) };
}

export { type SentInbox, type SentItem, sentInbox };
