/**
 * The web app's text: the one owner of every string it shows or speaks to a person, in English, the source that other
 * languages translate (mattpocock/cookout-decisions#137). Each string has a key, named for the file that shows it and
 * what it is there, such as `threadClosingBar.close`, so a missing or misspelled key fails the type check. The
 * `web-rules/no-bare-text` lint rule keeps strings out of the views.
 * A string takes its values in `{slots}`, so a translation can put them in any order: `textOf(key, values)` fills them,
 * and the type check asks for exactly the slots the string has. `countedText({ count, key })` picks a string's `.one` or
 * `.other` form by the count. `textWith(key, slots)` fills them with elements, such as a link inside a sentence.
 * `labelled(key)` is the CSS selector for what that string names, for finding a part of the page by its `aria-label`.
 * Call them while drawing or handling an event, never at a module's top level, so the text follows the language.
 */
import { Fragment, createElement } from "react";
import type { ReactNode } from "react";
import { english } from "./lib/english.ts";

type TextKey = keyof typeof english;

type SlotsIn<Pattern extends string> = Pattern extends `${string}{${infer Slot}}${infer Rest}`
  ? Exclude<Slot, ` ${string}`> | SlotsIn<Rest>
  : never;

type SlotsOf<Key extends TextKey> = SlotsIn<(typeof english)[Key]>;

type Given<Key extends TextKey, Value> = [SlotsOf<Key>] extends [never]
  ? readonly []
  : readonly [values: Readonly<Record<SlotsOf<Key>, Value>>];

type WithoutSlots<Key> = Key extends TextKey ? ([SlotsOf<Key>] extends [never] ? Key : never) : never;

type CountedForm<Key> = Key extends `${infer Form}.one` ? Form : never;

const SLOT = /\{(?<slot>\w+)\}/u;
const PAIR = 2;
const TEXT = 0;
const plural = new Intl.PluralRules("en");

interface Filling<Value> {
  readonly key: TextKey;
  readonly given: readonly Readonly<Record<string, Value>>[];
}

function filled<Value>({ given: [values = {}], key }: Filling<Value>): readonly (Value | string)[] {
  return english[key].split(SLOT).map((piece, at) => {
    if (at % PAIR === TEXT) {
      return piece;
    }
    return values[piece] ?? piece;
  });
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
export function textOf<Key extends TextKey>(key: Key, ...given: Given<Key, string | number>): string {
  return filled<string | number>({ given, key }).join("");
}

/**
 * A string that counts something, in the form its count takes.
 * @param counted The string's key, without `.one` or `.other`, and the count, which fills its `{count}`.
 * @returns The text to show, such as `1 reply` or `2 replies`.
 */
export function countedText(counted: Counted): string {
  const { count, key } = counted;
  if (plural.select(count) === "one") {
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
export function textWith<Key extends TextKey>(key: Key, ...given: Given<Key, ReactNode>): ReactNode {
  return createElement(Fragment, null, ...filled<ReactNode>({ given, key }));
}

/**
 * The CSS selector for an element whose `aria-label` is a string.
 * @param key The string's key.
 * @param given The value of each of its slots, for a string that has any.
 * @returns The attribute selector, such as `[aria-label="Sidebar"]`.
 */
export function labelled<Key extends TextKey>(key: Key, ...given: Given<Key, string | number>): string {
  return `[aria-label=${JSON.stringify(textOf(key, ...given))}]`;
}
