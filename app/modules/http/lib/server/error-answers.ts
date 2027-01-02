import { Array as Arr, Option, Predicate, SchemaIssue } from "effect";
import type { ErrorBody, ErrorResponse, SchemaProblem } from "../../index.ts";
import type { Schema } from "effect";
import { englishOf } from "../../index.ts";
import { serverTextIn } from "../../../text/server-text.ts";

const standardIssues = SchemaIssue.makeFormatterStandardSchemaV1();

type StandardIssue = ReturnType<typeof standardIssues>["issues"][number];

const isPathPart = Predicate.or(Predicate.isString, Predicate.isNumber);

function problemOf({ message, path = [] }: StandardIssue): SchemaProblem {
  const problem = { message, path: Arr.filter(path, isPathPart) };
  return Option.match(Option.fromNullOr(serverTextIn(message)), {
    onNone: () => problem,
    onSome: (messageText) => ({ ...problem, messageText }),
  });
}

function schemaProblemsIn({ issue }: Readonly<Pick<Schema.SchemaError, "issue">>): readonly SchemaProblem[] {
  return Arr.map(standardIssues(issue).issues, problemOf);
}

function errorResponseOf({ code, details, messageText }: ErrorBody): ErrorResponse {
  const error = { code, message: englishOf(messageText), messageText };
  if (Predicate.isUndefined(details)) {
    return { error };
  }
  return { error: { ...error, details } };
}

export { errorResponseOf, schemaProblemsIn };
