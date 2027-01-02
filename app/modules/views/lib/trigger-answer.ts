import { sentTextOf, textOf } from "../../text/index.ts";
import type { TriggerFailure } from "../../sdk/index.ts";

interface Shown {
  readonly answer: Pick<TriggerFailure, "error" | "errorText" | "status">;
  readonly silent: string;
}

function unansweredText({ answer: { error, errorText: text }, silent }: Shown): string {
  return sentTextOf({ english: error ?? silent, text });
}

function answerTextOf(shown: Shown): string {
  const { error: answered, status } = shown.answer;
  if (typeof status !== "number") {
    return unansweredText(shown);
  }
  const code = textOf("triggerAnswer.http", { status });
  if (typeof answered === "string") {
    return `${code}: ${answered}`;
  }
  return code;
}

export { answerTextOf };
