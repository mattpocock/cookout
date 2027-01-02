/**
 * Why a call was refused, in the language the web app is in: the one way a web module reads an error the SDK threw, so
 * no refusal shows in the server's English (the no-bare-server-text lint rule keeps the SDK's own `refusalOf` out of
 * them). A refusal with no key, such as one from an older server or a call that never reached it, keeps its message.
 */
import { CookoutError, refusalOf as englishRefusalOf } from "../sdk/index.ts";
import type { Refusal, SchemaProblem } from "../sdk/index.ts";
import { sentTextOf } from "./index.ts";

const NO_PROBLEMS: readonly SchemaProblem[] = [];

function shownProblem(problem: SchemaProblem): SchemaProblem {
  const message = sentTextOf({ english: problem.message, text: problem.messageText });
  return { message, path: problem.path };
}

/**
 * What a call was refused with.
 * @param error What it threw.
 * @returns Its code, and its message in the language.
 */
export function refusalOf(error: unknown): Refusal {
  const { code, message } = englishRefusalOf(error);
  if (!(error instanceof CookoutError)) {
    return { code, message };
  }
  return { code, message: sentTextOf({ english: message, text: error.messageText }) };
}

/**
 * Each way a request broke its schema.
 * @param error What the call threw.
 * @returns The problems, their messages in the language; none for any other error.
 */
export function schemaProblemsOf(error: unknown): readonly SchemaProblem[] {
  if (!(error instanceof CookoutError)) {
    return NO_PROBLEMS;
  }
  return error.schemaProblems.map((problem) => shownProblem(problem));
}
