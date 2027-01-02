/**
 * Why a call to a trigger URL got no answer, as the board says it: that it timed out, or that the URL couldn't be reached. A stored result
 * holds only the English, so `withErrorText` adds the key and values beside it as a result leaves the server, those
 * stored before keys existed included. What a trigger URL itself answered stays as it said it.
 */
import { englishOf, serverText } from "../text/server-text.ts";
import type { ServerText } from "../text/server-text.ts";
import type { TriggerResult } from "./index.ts";

const TIMEOUT_SECONDS = 10;
const TIMED_OUT = serverText("server.triggers.timedOut", { seconds: TIMEOUT_SECONDS });
const UNREACHABLE = serverText("server.triggers.unreachable");

const byEnglish: ReadonlyMap<string, ServerText> = new Map(
  [TIMED_OUT, UNREACHABLE].map((text) => [englishOf(text), text]),
);

/** How long the board waits for a trigger URL's answer, in seconds. */
export const triggerTimeoutSeconds = TIMEOUT_SECONDS;

/** The `error` of a result for each reason a call got no answer. */
export const noAnswer = { timedOut: englishOf(TIMED_OUT), unreachable: englishOf(UNREACHABLE) } as const;

/**
 * A call's result with the key and values of its `error`, when the board said it.
 * @param result The result, or the failure an alert keeps of it.
 * @returns It, with `errorText` if the URL gave no answer.
 */
export function withErrorText<Result extends Pick<TriggerResult, "error" | "errorText" | "status">>(
  result: Result,
): Result {
  const errorText = byEnglish.get(result.error ?? "") ?? null;
  if (errorText === null || typeof result.status === "number") {
    return result;
  }
  return { ...result, errorText };
}
