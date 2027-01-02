import { Array as Arr, Effect, Option, String as Str } from "effect";
import type { Refusal } from "../../../http/index.ts";
import type { ServerText } from "../../../text/server-text.ts";
import type { TriggerHeader } from "../../index.ts";
import { serverText } from "../../../http/index.ts";
import { triggerHeaderInvalid } from "../../index.ts";

const BAD_REQUEST = 400;
const MOST_HEADERS = 20;
const HTTP_TOKEN = /^[\w!#$%&'*+.^`|~-]+$/u;
const CONTROL_BUT_TAB = /[\p{Cc}--[\t]]/v;

const REFUSED: ReadonlySet<string> = new Set([
  "authorization",
  "connection",
  "content-length",
  "content-type",
  "host",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

function nameProblem(name: string): Option.Option<ServerText> {
  if (!HTTP_TOKEN.test(name)) {
    return Option.some(serverText("server.triggers.headerName", { name }));
  }
  if (REFUSED.has(Str.toLowerCase(name))) {
    return Option.some(serverText("server.triggers.headerRefused", { name }));
  }
  return Option.none();
}

function valueProblem({ name, value }: TriggerHeader): Option.Option<ServerText> {
  if (Str.isEmpty(value)) {
    return Option.some(serverText("server.triggers.headerEmpty", { name }));
  }
  if (CONTROL_BUT_TAB.test(value)) {
    return Option.some(serverText("server.triggers.headerControl", { name }));
  }
  return Option.none();
}

function problemOf(headers: readonly TriggerHeader[]): Option.Option<ServerText> {
  if (headers.length > MOST_HEADERS) {
    return Option.some(serverText("server.triggers.headersTooMany", { most: MOST_HEADERS }));
  }
  const names = Arr.map(headers, ({ name }) => Str.toLowerCase(name));
  if (new Set(names).size < names.length) {
    return Option.some(serverText("server.triggers.headerTwice"));
  }
  return Arr.findFirst(headers, (header) => Option.orElse(nameProblem(header.name), () => valueProblem(header)));
}

function checkedHeaders(asked: readonly TriggerHeader[] | undefined): Effect.Effect<readonly TriggerHeader[], Refusal> {
  const headers = asked ?? [];
  return Option.match(problemOf(headers), {
    onNone: () => Effect.succeed(Arr.map(headers, ({ name, value }) => ({ name: Str.toLowerCase(name), value }))),
    onSome: (messageText) => Effect.fail({ code: triggerHeaderInvalid, messageText, status: BAD_REQUEST }),
  });
}

export { checkedHeaders };
