/**
 * Why a call failed when the SDK, not the server, says so, such as an answer it can't read. `sdkText(key, values)` gives
 * both halves of a `CookoutError`'s reason: its English `message`, and the same as a `ServerText` in `messageText`,
 * which the web app shows in the person's language (mattpocock/cookout-decisions#149). Its strings are in
 * `lib/english/sdk.ts`, apart from the server's, so the published SDK carries none of those.
 */
import type { Given } from "./lib/slots.ts";
import type { ServerText } from "./server-text.ts";
import { filledIn } from "./lib/slots.ts";
import { sdkStrings } from "./lib/english/sdk.ts";

const NO_VALUES = {};

/** Why a call failed, in English and as a key and values. */
export interface SdkText {
  readonly message: string;
  readonly messageText: ServerText;
}

/**
 * Why a call failed, for a `CookoutError` the SDK makes.
 * @param key The string's key.
 * @param given The value of each of its slots, for a string that has any.
 * @returns Its English, and its key and values.
 */
export function sdkText<Key extends keyof typeof sdkStrings>(
  key: Key,
  ...given: Given<(typeof sdkStrings)[Key], string | number>
): SdkText {
  const [values = NO_VALUES] = given;
  const message = filledIn<string | number>({ pattern: sdkStrings[key], values }).join("");
  return { message, messageText: { key, values } };
}
