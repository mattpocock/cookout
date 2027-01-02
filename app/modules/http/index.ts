/**
 * The cookout's wire protocol, shared by the server, the SDK and the web: route
 * paths, the error body every refusal uses, the union of every error code, and
 * the check that ties each backend Schema to its plain-TS wire type.
 */
import type { ErrorCode } from "./lib/error-codes.ts";
import type { IsoTime } from "../time/index.ts";
import type { ServerText } from "../text/server-text.ts";

type Same<Left, Right> = [Left] extends [Right] ? ([Right] extends [Left] ? true : false) : false;
type SameShape<Left, Right> = Same<Left, Right> extends true ? Same<keyof Left, keyof Right> : false;
type Matching<Schema extends { readonly Type: unknown }, Wire> =
  SameShape<Schema["Type"], Wire> extends true ? unknown : { readonly wireMismatch: Wire };

const ECHO_LIMIT = 100;
const ECHO_START = 0;
const WEB_PROTOCOLS: ReadonlySet<string> = new Set(["http:", "https:"]);

/** The path of the health check, the one route without a token. */
export const healthPath = "/v1/health";

/** The path a `POST` to cuts a test's `cuttableRelay`: it drops every connection through it and holds new requests. */
export const relayCutPath = "/__relay/cut";

/** The path a `POST` to restores a cut `cuttableRelay`: the requests it held go through, and new ones too. */
export const relayRestorePath = "/__relay/restore";

/**
 * The path a `POST` to opens another `cuttableRelay` to the same server, answering `{ url }`: one that is cut and
 * restored on its own, so tests running at once each cut only their own link.
 */
export const relayOpenPath = "/__relay/open";

/**
 * The path a `POST` to, with `{ days }`, moves the dev program's adjustable clock that many days forward, for a
 * browser test or screenshot that needs days to pass. `board start` has no such clock.
 */
export const clockForwardPath = "/__clock/forward";

/** The answer to the health check: the server's clock and the version of cookout it runs. */
export interface HealthResponse {
  readonly status: "ok";
  readonly time: IsoTime;
  readonly version: string;
}

/** Every code a cookout server refuses with, and one of them. */
export { type ErrorCode, errorCodes } from "./lib/error-codes.ts";

/** How a refusal says why: a key and values, never English alone (`../text/server-text.ts`). */
export { englishOf, ruleMessage, serverText } from "../text/server-text.ts";

/**
 * Every code the SDK gives that no server sends: a `CookoutError`'s `bad_response` and `url_missing`, and
 * `refusalOf`'s `unreachable`.
 */
export const clientErrorCodes = ["bad_response", "url_missing", "unreachable"] as const;

/** A code the SDK gives that no server sends. */
export type ClientErrorCode = (typeof clientErrorCodes)[number];

/**
 * The error body of a refusal, as the server builds it. It says why only as a key and values, so no refusal can be
 * written in English alone; `message` is rendered from them as it is answered.
 */
export interface ErrorBody {
  readonly code: ErrorCode;
  readonly messageText: ServerText;
  readonly details?: unknown;
}

/**
 * Every refusal's body on the wire. The server answers only with an
 * `ErrorCode`, but a client accepts any non-empty code, so a client older
 * than the server still reads the codes added after it.
 */
export interface ErrorResponse {
  readonly error: {
    readonly code: string;
    /** Why, in English. */
    readonly message: string;
    /** The same as a key and values, which the web app shows in the reader's language. Absent from a server before #1389. */
    readonly messageText?: ServerText;
    readonly details?: unknown;
  };
}

/** One way a request broke a schema: what is wrong, and where (`path` from the body's top, such as `["data", "branch"]`). */
export interface SchemaProblem {
  readonly message: string;
  /** What is wrong as a key and values, when the server has them. */
  readonly messageText?: ServerText;
  readonly path: readonly (string | number)[];
}

/** The `details` of an `invalid_request` refusal: every way the request broke its schema. */
export type SchemaProblems = readonly SchemaProblem[];

/** A refusal a backend handler fails with: the HTTP status and the error body to answer with. */
export type Refusal = ErrorBody & {
  readonly status: number;
};

/**
 * `value` as a refusal's message may echo it: at most 100 characters, then
 * `…`, so a caller's path or name can't make the message as long as the request.
 * @param value The path or name the caller sent.
 * @returns The text to put in the message.
 */
export function echoed(value: string): string {
  if (value.length <= ECHO_LIMIT) {
    return value;
  }
  return `${value.slice(ECHO_START, ECHO_LIMIT)}…`;
}

/**
 * Whether `text` is an absolute http or https URL, the one web-URL check the
 * wire Schemas share.
 * @param text The text the caller sent.
 * @returns `true` if it parses as a URL whose protocol is `http:` or `https:`.
 */
export function isWebUrl(text: string): boolean {
  return URL.canParse(text) && WEB_PROTOCOLS.has(new URL(text).protocol);
}

/**
 * Returns the backend Schema unchanged, and fails to compile unless the type it
 * decodes to and the wire type are assignable both ways and have the same keys.
 * @returns The check, which takes the Schema.
 */
export function matchesWire<Wire>(): <Schema extends { readonly Type: unknown }>(
  schema: Schema & Matching<Schema, Wire>,
) => Schema {
  return (schema) => schema;
}
