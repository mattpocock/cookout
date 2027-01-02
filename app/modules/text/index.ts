/**
 * The web app's text: the one owner of every string it shows or speaks to a person, in English, the source that other
 * languages translate (mattpocock/cookout-decisions#137). `languages` are the languages it has, English first, each with
 * its BCP 47 tag, its own name for itself and its text by key; a key it lacks shows the English. `speak(language)` sets
 * the one every string is in from then on, and `spoken()` is that one. Only the `language` store calls `speak`. Each string has a key, named for the file that shows it and
 * what it is there, such as `threadClosingBar.close`, so a missing or misspelled key fails the type check. The
 * no-bare-text lint rule keeps strings out of the views.
 * A string takes its values in `{slots}`, so a translation can put them in any order: `textOf(key, values)` fills them,
 * and the type check asks for exactly the slots the string has. `countedText({ count, key })` picks a string's `.one` or
 * `.other` form by the count. A number in a slot named `{count}` is written as the language writes numbers, as
 * `numberText(value)` and `decimalText(value)` write one that stands alone. `textWith(key, slots)` fills them with elements, such as a link inside a sentence.
 * `listText(parts)` joins parts as the language lists them. The one Chinese word
 * each glossary term has is in `lib/chinese/terms.json`, and the Simplified Chinese uses it everywhere.
 * `rowText(parts)` puts details in a row with no "and". `serverTextOf(text)` is a string the server also says
 * (`server-text.ts`), in the language; `sentTextOf({ english, text })` is one it sent, or its English when it came with
 * no key or one this build lacks. `refusals.ts` gives a refusal's the same way. `unkeyedTextOf({ english, general })` is
 * for text that never has a key, such as the browser's own "Failed to fetch": a general sentence in every other language.
 * `labelled(key)` is the CSS selector for what that string names, for finding a part of the page by its `aria-label`.
 * Call them while drawing or handling an event, never at a module's top level, so the text follows the language.
 */
import { Fragment, createElement } from "react";
import type { Given, SlotsIn } from "./lib/slots.ts";
import type { ServerText, ServerTextValue } from "./server-text.ts";
import type { Language } from "./lib/languages.ts";
import type { ReactNode } from "react";
import type { TextKey } from "./lib/english.ts";
import { english } from "./lib/english.ts";
import { englishOf } from "./server-text.ts";
import { filledIn } from "./lib/slots.ts";
import { languages } from "./lib/languages.ts";

type Patterns = typeof english;

type SlotsOf<Key extends TextKey> = SlotsIn<Patterns[Key]>;

type WithoutSlots<Key> = Key extends TextKey ? ([SlotsOf<Key>] extends [never] ? Key : never) : never;

type CountedForm<Key> = Key extends `${infer Form}.one` ? Form : never;

const COUNT = "count";
const NO_DECIMALS = 0;
const ONE_DECIMAL = 1;

interface Speaking {
  readonly language: Language;
  readonly plural: Intl.PluralRules;
}

function speakingIn(language: Language): Speaking {
  return { language, plural: new Intl.PluralRules(language.tag) };
}

const [ENGLISH] = languages;
const ENGLISH_LISTS = "en-GB";
const inEnglish = speakingIn(ENGLISH);
let speaking = inEnglish;

interface Filling<Value> {
  readonly key: TextKey;
  readonly given: readonly Readonly<Record<string, Value>>[];
}

function filled<Value>({ given: [values = {}], key }: Filling<Value>): readonly (Value | string)[] {
  return filledIn({ pattern: speaking.language.text[key] ?? english[key], values });
}

function digitsOf(value: number, decimals: number): string {
  const digits = { maximumFractionDigits: decimals, minimumFractionDigits: decimals };
  return new Intl.NumberFormat(speaking.language.tag, digits).format(value);
}

function listsTag(): string {
  if (speaking.language === ENGLISH) {
    return ENGLISH_LISTS;
  }
  return speaking.language.tag;
}

function slotText(slot: string, value: string | number): string {
  if (slot === COUNT && typeof value === "number") {
    return digitsOf(value, NO_DECIMALS);
  }
  return String(value);
}

function pluralsOf(key: TextKey): Intl.PluralRules {
  if (key in speaking.language.text) {
    return speaking.plural;
  }
  return inEnglish.plural;
}

interface Listed {
  readonly parts: readonly string[];
  readonly style: "long" | "narrow";
}

function listed({ parts, style }: Listed): string {
  return new Intl.ListFormat(listsTag(), { style, type: "conjunction" }).format(parts);
}

function isTextKey(key: string): key is TextKey {
  return Object.hasOwn(english, key);
}

function serverSlotText(slot: string, value: ServerTextValue): string {
  if (typeof value === "string" || typeof value === "number") {
    return slotText(slot, value);
  }
  return listed({ parts: value, style: "long" });
}

export { type Language, languages } from "./lib/languages.ts";

/**
 * Sets the language every string is in from now on. What is already drawn keeps its text until it is drawn again.
 * @param language One of `languages`.
 */
export function speak(language: Language): void {
  speaking = speakingIn(language);
}

/**
 * The language every string is in.
 * @returns The language `speak` last set, or English.
 */
export function spoken(): Language {
  return speaking.language;
}

/**
 * A whole number on its own, as the language writes it.
 * @param value The number, rounded to a whole one.
 * @returns Its digits, grouped, such as `1,234`.
 */
export function numberText(value: number): string {
  return digitsOf(value, NO_DECIMALS);
}

/**
 * A number with one decimal, as the language writes it.
 * @param value The number.
 * @returns Its digits, such as `1.5`.
 */
export function decimalText(value: number): string {
  return digitsOf(value, ONE_DECIMAL);
}

/**
 * Several things in one phrase, as the language lists them.
 * @param parts The things, in order.
 * @returns The phrase, such as `Mon, Wed and Fri`.
 */
export function listText(parts: readonly string[]): string {
  return listed({ parts, style: "long" });
}

/**
 * Several details in a row, as the language separates them, with no "and".
 * @param parts The details, in order.
 * @returns The row, such as `Firefox on macOS, 192.0.2.1, 14:02`.
 */
export function rowText(parts: readonly string[]): string {
  return listed({ parts, style: "narrow" });
}

/** The key of a string with no slots, as a table of labels holds them until they are drawn. */
export type PlainTextKey = WithoutSlots<TextKey>;

/** The key of a string that has a form for one and a form for other counts, without its `.one` or `.other`. */
export type CountedKey = CountedForm<TextKey>;

/** A string that counts something, and its count. */
export interface Counted {
  readonly count: number;
  readonly key: CountedKey;
}

/**
 * A string, with its slots filled.
 * @param key The string's key.
 * @param given The value of each of its slots, for a string that has any.
 * @returns The text to show.
 */
export function textOf<Key extends TextKey>(key: Key, ...given: Given<Patterns[Key], string | number>): string {
  const values = given.map((each) =>
    Object.fromEntries(
      Object.entries<string | number>(each).map(([slot, value]: readonly [string, string | number]) => [
        slot,
        slotText(slot, value),
      ]),
    ),
  );
  return filled<string>({ given: values, key }).join("");
}

/**
 * A string that counts something, in the form its count takes.
 * @param counted The string's key, without `.one` or `.other`, and the count, which fills its `{count}`.
 * @returns The text to show, such as `1 reply` or `2 replies`.
 */
export function countedText(counted: Counted): string {
  const { count, key } = counted;
  if (pluralsOf(`${key}.one`).select(count) === "one") {
    return textOf(`${key}.one`, { count });
  }
  return textOf(`${key}.other`, { count });
}

/**
 * A string with elements in its slots, such as a link to the person it names.
 * @param key The string's key.
 * @param given What to draw in each of its slots.
 * @returns The text and the elements, in the string's order.
 */
export function textWith<Key extends TextKey>(key: Key, ...given: Given<Patterns[Key], ReactNode>): ReactNode {
  return createElement(Fragment, null, ...filled<ReactNode>({ given, key }));
}

/**
 * The CSS selector for an element whose `aria-label` is a string.
 * @param key The string's key.
 * @param given The value of each of its slots, for a string that has any.
 * @returns The attribute selector, such as `[aria-label="Sidebar"]`.
 */
export function labelled<Key extends TextKey>(key: Key, ...given: Given<Patterns[Key], string | number>): string {
  return `[aria-label=${JSON.stringify(textOf(key, ...given))}]`;
}

/** Text as the server sent it: its English, and its key and values when it has them. */
export interface FromServer {
  readonly english: string;
  readonly text: ServerText | null | undefined;
}

/**
 * Text the server sent, in the language every string is in.
 * @param sent The English the server sent, and the key and values it sent beside it, if any.
 * @returns The text to show: the English for a key this build lacks, as a newer server may send.
 */
export function sentTextOf(sent: FromServer): string {
  const text = sent.text ?? null;
  if (text === null || !isTextKey(text.key)) {
    return sent.english;
  }
  const values = Object.entries(text.values).map(
    ([slot, value]: readonly [string, ServerTextValue]) => [slot, serverSlotText(slot, value)] as const,
  );
  return filled<string>({ given: [Object.fromEntries(values)], key: text.key }).join("");
}

/** Text with no key, as it came, and what it says in general. */
export interface Unkeyed {
  readonly english: string;
  readonly general: string;
}

/**
 * Text that comes only in English, such as the browser's own "Failed to fetch", for a person to read.
 * @param unkeyed What to choose between.
 * @param unkeyed.english The English, as it came.
 * @param unkeyed.general A general sentence from this module to stand in for it.
 * @returns The English when every string is in English, else the general sentence.
 */
export function unkeyedTextOf({ english: raw, general }: Unkeyed): string {
  if (speaking.language === ENGLISH) {
    return raw;
  }
  return general;
}

/**
 * A string the server also says, in the language every string is in.
 * @param text Its key and values.
 * @returns The text to show.
 */
export function serverTextOf(text: ServerText): string {
  return sentTextOf({ english: englishOf(text), text });
}
