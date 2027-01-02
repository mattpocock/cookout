/**
 * The text the server sends that a person may read, such as why it refused a request
 * (mattpocock/cookout-decisions#143). The server says each one as a `ServerText`: the key of a string in
 * `lib/english/server-*.ts` and the values in its slots. Beside it goes its English, `englishOf` it, for the CLI, an
 * older client and a reader without the web app's text; the web app shows the key in the person's language with
 * `sentTextOf` from `index.ts`. This entry has no React, so the server and the SDK may import it.
 * `serverTextIn(english)` is the other way round, for a string with no slots that reaches the server's edge as English,
 * such as a schema rule's message, which `ruleMessage(key)` gives.
 */
import type { Given } from "./lib/slots.ts";
import { filledIn } from "./lib/slots.ts";
import { serverAccessText } from "./lib/english/server-access.ts";
import { serverBoardText } from "./lib/english/server-board.ts";

const serverEnglish = { ...serverAccessText, ...serverBoardText } as const;

type Patterns = typeof serverEnglish;

type WithoutSlots<Key extends keyof Patterns> = Key extends keyof Patterns
  ? Given<Patterns[Key], unknown> extends readonly []
    ? Key
    : never
  : never;

const LIST_SEPARATOR = ", ";
const NO_VALUES = {};

const patterns: ReadonlyMap<string, string> = new Map(Object.entries<string>(serverEnglish));

const keysByEnglish: ReadonlyMap<string, string> = new Map(
  Object.entries<string>(serverEnglish).map(([key, english]: readonly [string, string]) => [english, key]),
);

function inEnglish(value: string | number | readonly string[]): string {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  return value.join(LIST_SEPARATOR);
}

/** The key of a string the server says. */
export type ServerTextKey = keyof Patterns;

/** What fills a slot of a `ServerText`; a list is joined the way the reader's language joins one. */
export type ServerTextValue = string | number | readonly string[];

/**
 * Text the server sends for a person to read: its key and the values in its slots. On the wire the key is any string,
 * since a newer server may send one this client lacks; show the English sent beside it then.
 */
export interface ServerText {
  readonly key: string;
  readonly values: Readonly<Record<string, ServerTextValue>>;
}

/**
 * Text for the server to send.
 * @param key The string's key.
 * @param given The value of each of its slots, for a string that has any.
 * @returns The key and values, as they go on the wire.
 */
export function serverText<Key extends ServerTextKey>(
  key: Key,
  ...given: Given<Patterns[Key], ServerTextValue>
): ServerText {
  const [values = NO_VALUES] = given;
  return { key, values };
}

/**
 * A `ServerText` in English, as the CLI prints it.
 * @param text The key and values.
 * @returns The English, its slots filled.
 */
export function englishOf(text: ServerText): string {
  return filledIn<ServerTextValue>({ pattern: patterns.get(text.key) ?? text.key, values: text.values })
    .map((piece) => inEnglish(piece))
    .join("");
}

/**
 * The message of a schema's rule: the English of a string with no slots, which `serverTextIn` finds the key of again.
 * @param key The string's key.
 * @returns Its English.
 */
export function ruleMessage(key: WithoutSlots<ServerTextKey>): string {
  return serverEnglish[key];
}

/**
 * The `ServerText` whose English is `english`, for a string with no slots.
 * @param english The English.
 * @returns Its key, or `null` when the server has no such string.
 */
export function serverTextIn(english: string): ServerText | null {
  const key = keysByEnglish.get(english) ?? null;
  if (key === null) {
    return null;
  }
  return { key, values: NO_VALUES };
}
