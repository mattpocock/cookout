import { Option, Record } from "effect";
import type { ServerText, ServerTextKey } from "../../../text/server-text.ts";
import { serverText } from "../../../text/server-text.ts";

interface Problem {
  readonly keyword: string;
  readonly message: string;
  readonly params: object;
}

const KEYS: Readonly<Record<string, ServerTextKey>> = {
  additionalProperties: "server.data.additionalProperties",
  anyOf: "server.data.anyOf",
  const: "server.data.const",
  enum: "server.data.enum",
  exclusiveMaximum: "server.data.comparison",
  exclusiveMinimum: "server.data.comparison",
  format: "server.data.format",
  maxItems: "server.data.maxItems",
  maxLength: "server.data.maxLength",
  maxProperties: "server.data.maxProperties",
  maximum: "server.data.comparison",
  minItems: "server.data.minItems",
  minLength: "server.data.minLength",
  minProperties: "server.data.minProperties",
  minimum: "server.data.comparison",
  multipleOf: "server.data.multipleOf",
  not: "server.data.not",
  oneOf: "server.data.oneOf",
  pattern: "server.data.pattern",
  required: "server.data.required",
  type: "server.data.type",
  uniqueItems: "server.data.uniqueItems",
};

function dataProblemText({ keyword, message, params }: Problem): ServerText {
  return Option.match(Record.get(KEYS, keyword), {
    onNone: () => serverText("server.data.other", { problem: message }),
    onSome: (key) => ({ key, values: Record.map({ ...params }, String) }),
  });
}

export { dataProblemText };
