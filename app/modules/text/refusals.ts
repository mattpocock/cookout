/**
 * Why a call was refused, in the language the web app is in: the one way a web module reads an error the SDK threw, so
 * no refusal shows in the server's English (the no-bare-server-text lint rule keeps the SDK's own `refusalOf` out of
 * them). A refusal with no key, from an older server, keeps its message. What comes only in English, a schema library's
 * message or what the browser threw when a call got no answer, keeps its words in English and is a general sentence in
 * any other language.
 */
import { CookoutError, refusalOf as englishRefusalOf } from "../sdk/index.ts";
import type { Refusal, SchemaProblem } from "../sdk/index.ts";
import { sentTextOf, textOf, unkeyedTextOf } from "./index.ts";

const NO_PROBLEMS: readonly SchemaProblem[] = [];

const FIELD_SEPARATOR = ".";

function generalProblem({ path }: SchemaProblem): string {
  const field = path.join(FIELD_SEPARATOR);
  if (field === "") {
    return textOf("refusals.requestInvalid");
  }
  return textOf("refusals.fieldInvalid", { field });
}

function problemMessage(problem: SchemaProblem): string {
  const { message: english, messageText: text = null } = problem;
  if (text === null) {
    return unkeyedTextOf({ english, general: generalProblem(problem) });
  }
  return sentTextOf({ english, text });
}

function shownProblem(problem: SchemaProblem): SchemaProblem {
  return { message: problemMessage(problem), path: problem.path };
}

/**
 * What a call was refused with.
 * @param error What it threw.
 * @returns Its code, and its message in the language.
 */
export function refusalOf(error: unknown): Refusal {
  const { code, message } = englishRefusalOf(error);
  if (!(error instanceof CookoutError)) {
    return { code, message: unkeyedTextOf({ english: message, general: textOf("refusals.noAnswer") }) };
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
