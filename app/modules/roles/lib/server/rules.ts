import { Effect, Option, Predicate } from "effect";
import { echoed, serverText } from "../../../http/index.ts";
import { hereName, isRoleName, reservedRoleName } from "../../index.ts";
import type { IdentityName } from "../../../identities/index.ts";
import type { Refusal } from "../../../http/index.ts";
import type { RoleName } from "../../index.ts";
import { isIdentityName } from "../../../identities/index.ts";

const CONFLICT = 409;
const NOT_FOUND = 404;

const RESERVED_FOR: ReadonlyMap<string, "server.roles.reservedForAgents" | "server.roles.reservedForFollowers"> =
  new Map([
    [reservedRoleName, "server.roles.reservedForAgents"],
    [hereName, "server.roles.reservedForFollowers"],
  ]);

function roleExists(name: string): Refusal {
  const reservedFor = RESERVED_FOR.get(name);
  if (Predicate.isNotUndefined(reservedFor)) {
    return {
      code: "role_exists",
      messageText: serverText(reservedFor, { name }),
      status: CONFLICT,
    };
  }
  return { code: "role_exists", messageText: serverText("server.roles.taken", { name }), status: CONFLICT };
}

function missingRole(name: string): Refusal {
  return {
    code: "role_not_found",
    messageText: serverText("server.roles.missingRole", { name: echoed(name) }),
    status: NOT_FOUND,
  };
}

function missingMember(name: string): Refusal {
  return {
    code: "identity_not_found",
    messageText: serverText("server.identities.identityNotFound", { name: echoed(name) }),
    status: NOT_FOUND,
  };
}

function found(
  name: string,
): <Value, Failure>(outcome: Effect.Effect<Value | undefined, Failure>) => Effect.Effect<Value, Refusal | Failure> {
  return (outcome) => Effect.filterOrFail(outcome, Predicate.isNotUndefined, () => missingRole(name));
}

function named(name: string): Effect.Effect<RoleName, Refusal> {
  if (isRoleName(name)) {
    return Effect.succeed(name);
  }
  return Effect.fail(missingRole(name));
}

function asMember(identity: string): Option.Option<IdentityName> {
  return Option.liftPredicate(identity, isIdentityName);
}

export { asMember, found, missingMember, named, roleExists };
