import { Array as Arr, Effect, Option, Schema } from "effect";
import type { ErrorBody, Refusal } from "../../index.ts";
import { HttpServerError, HttpServerResponse } from "effect/http";
import { echoed, errorCodes, serverText } from "../../index.ts";
import { errorResponseOf, schemaProblemsIn } from "./error-answers.ts";
import { ErrorResponseSchema } from "./wire.ts";
import { ServerTextSchema } from "../../../text/server.ts";

const isRefusal = Schema.is(
  Schema.Struct({
    code: Schema.Literals(errorCodes),
    details: Schema.optionalKey(Schema.Unknown),
    messageText: ServerTextSchema,
    status: Schema.Int,
  }),
);

const isTagged = Schema.is(Schema.Struct({ _tag: Schema.String }));

const refusal = (status: number, error: ErrorBody): Refusal => ({ status, ...error });

const internal = refusal(500, { code: "internal_error", messageText: serverText("server.http.internal") });

const byTag: Readonly<Record<string, Refusal>> = {
  StorageUnavailable: refusal(503, {
    code: "storage_unavailable",
    messageText: serverText("server.http.storageUnavailable"),
  }),
};

export const methodNotAllowed = (method: string, path: string): Refusal =>
  refusal(405, {
    code: "method_not_allowed",
    messageText: serverText("server.http.methodNotAllowed", { method, path: echoed(path) }),
  });

export const notFound = (method: string, path: string): Refusal =>
  refusal(404, { code: "not_found", messageText: serverText("server.http.notFound", { method, path: echoed(path) }) });

interface Guarded {
  readonly address: string;
  readonly host: string;
  readonly method: string;
  readonly origin: string;
  readonly publicUrl: string;
}

const FORBIDDEN = 403;
const MISDIRECTED = 421;
const LOOPBACK_NAMES = ["127.0.0.1", "localhost", "[::1]"];
const READ_METHODS = new Set(["GET", "HEAD"]);

function foreignHost(host: string): Refusal {
  return refusal(MISDIRECTED, {
    code: "foreign_host",
    messageText: serverText("server.http.foreignHost", { host: echoed(host) }),
  });
}

function foreignOrigin(origin: string): Refusal {
  return refusal(FORBIDDEN, {
    code: "foreign_origin",
    messageText: serverText("server.http.foreignOrigin", { origin: echoed(origin) }),
  });
}

function hostOf(origin: string): string {
  if (!URL.canParse(origin)) {
    return "";
  }
  return new URL(origin).host;
}

function publicHosts(publicUrl: string): readonly string[] {
  const host = hostOf(publicUrl);
  if (host === "") {
    return [];
  }
  return [host];
}

function hostsAt(address: string, publicUrl: string): ReadonlySet<string> {
  const listening = new URL(address);
  return new Set([
    ...Arr.map(LOOPBACK_NAMES, (name) => `${name}:${listening.port}`),
    listening.host,
    ...publicHosts(publicUrl),
  ]);
}

function isForeignWrite({ method, origin }: Guarded, hosts: ReadonlySet<string>): boolean {
  return origin !== "" && !READ_METHODS.has(method) && !hosts.has(hostOf(origin));
}

function guardRefusal(request: Guarded): Option.Option<Refusal> {
  const hosts = hostsAt(request.address, request.publicUrl);
  if (!hosts.has(request.host)) {
    return Option.some(foreignHost(request.host));
  }
  if (isForeignWrite(request, hosts)) {
    return Option.some(foreignOrigin(request.origin));
  }
  return Option.none();
}

const fromParseError = (error: HttpServerError.RequestParseError): Refusal =>
  error.reason === "BodyTooLarge"
    ? refusal(413, { code: "body_too_large", messageText: serverText("server.http.bodyTooLarge") })
    : refusal(400, { code: "invalid_json", messageText: serverText("server.http.invalidJson") });

const fromSchemaError = (error: Schema.SchemaError): Refusal =>
  refusal(400, {
    code: "invalid_request",
    details: schemaProblemsIn(error),
    messageText: serverText("server.http.invalidRequest"),
  });

const parseErrorIn = (error: unknown) => (error instanceof HttpServerError.HttpServerError ? error.reason : error);

const fromServerError = (error: unknown): Refusal | undefined => {
  const reason = parseErrorIn(error);
  if (reason instanceof HttpServerError.RequestParseError) {
    return fromParseError(reason);
  }
  return Schema.isSchemaError(error) ? fromSchemaError(error) : undefined;
};

export const toRefusal = (error: unknown): Refusal => {
  if (isRefusal(error)) {
    return error;
  }
  const tagged = isTagged(error) ? byTag[error._tag] : undefined;
  return tagged ?? fromServerError(error) ?? internal;
};

export const respond = (refused: Refusal) =>
  HttpServerResponse.schemaJson(ErrorResponseSchema)(errorResponseOf(refused), { status: refused.status }).pipe(
    Effect.orDie,
  );

export { guardRefusal };
