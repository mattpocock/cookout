import { Caller, ownsAgent, requireOwnerOrAdmin } from "./auth.ts";
import { DateTime, Effect, Predicate, String as Str } from "effect";
import type { HumanIdentity, Identity, IdentityName } from "../../index.ts";
import { echoed, serverText } from "../../../http/index.ts";
import type { IsoTime } from "../../../time/index.ts";
import type { Option } from "effect";
import type { PublicId } from "../../../logins/index.ts";
import type { Refusal } from "../../../http/index.ts";
import { Storage } from "../../../storage/server.ts";
import type { StorageUnavailable } from "../../../storage/server.ts";
import { isExpiresIn } from "./login-wire.ts";
import { isIdentityName } from "../../index.ts";
import { isPublicId } from "../../../logins/index.ts";
import { isoTimeOf } from "../../../time/server.ts";

const BAD_REQUEST = 400;
const FORBIDDEN = 403;
const NOT_FOUND = 404;
const CONFLICT = 409;
const UNIT_LENGTH = 1;
const START = 0;
const SECOND = 1;
const MINUTE = 60;
const HOUR = 3600;
const DAY = 86_400;
function secondsIn(unit: string): number {
  switch (unit) {
    case "d": {
      return DAY;
    }
    case "h": {
      return HOUR;
    }
    case "m": {
      return MINUTE;
    }
    default: {
      return SECOND;
    }
  }
}

type Params = Readonly<Record<string, string>>;
type Fails<Value> = Effect.Effect<Value, Refusal | StorageUnavailable, Caller | Storage>;

const humanOnly: Refusal = {
  code: "human_only",
  messageText: serverText("server.identities.agentKeyHumanOnly"),
  status: FORBIDDEN,
};

const keyNameInvalid: Refusal = {
  code: "agent_key_name_invalid",
  messageText: serverText("server.identities.keyNameInvalid"),
  status: BAD_REQUEST,
};

const expiryInvalid: Refusal = {
  code: "agent_key_expiry_invalid",
  messageText: serverText("server.identities.expiryInvalid"),
  status: BAD_REQUEST,
};

const keyNotFound: Refusal = {
  code: "agent_key_not_found",
  messageText: serverText("server.identities.keyNotFound"),
  status: NOT_FOUND,
};

function agentNotFound(name: string): Refusal {
  return {
    code: "identity_not_found",
    messageText: serverText("server.identities.agentNotFound", { name: echoed(name) }),
    status: NOT_FOUND,
  };
}

function notOwner(name: IdentityName): Refusal {
  return {
    code: "not_owner",
    messageText: serverText("server.identities.agentKeyNotOwner", { name }),
    status: FORBIDDEN,
  };
}

function nameTaken(name: string): Refusal {
  return {
    code: "agent_key_name_taken",
    messageText: serverText("server.identities.keyNameTaken", { name: echoed(name) }),
    status: CONFLICT,
  };
}

function isHuman(caller: Identity): caller is HumanIdentity {
  return caller.kind === "human";
}

function agentOf(params: Params): Fails<Identity> {
  return Effect.gen(function* findAgent() {
    const name = String(params["name"]);
    if (!isIdentityName(name)) {
      return yield* Effect.fail(agentNotFound(name));
    }
    const storage = yield* Storage;
    const found = yield* storage.findIdentityByName(name);
    if (Predicate.isUndefined(found) || found.kind !== "agent") {
      return yield* Effect.fail(agentNotFound(name));
    }
    return found;
  });
}

function ownedAgent(params: Params): Fails<Identity> {
  return Effect.gen(function* checkOwnedAgent() {
    const caller = yield* Effect.filterOrFail(Caller, isHuman, () => humanOnly);
    const agent = yield* agentOf(params);
    if (!ownsAgent({ caller, target: agent })) {
      return yield* Effect.fail(notOwner(agent.name));
    }
    return agent;
  });
}

function managedAgent(params: Params): Fails<Identity> {
  return Effect.gen(function* checkManagedAgent() {
    const agent = yield* agentOf(params);
    yield* requireOwnerOrAdmin(agent.name);
    return agent;
  });
}

interface Expiring {
  readonly expiresIn: string | undefined;
  readonly now: DateTime.Utc;
}

function expiryOf({ expiresIn, now }: Expiring): Effect.Effect<Option.Option<IsoTime>, Refusal> {
  if (Predicate.isUndefined(expiresIn)) {
    return Effect.succeedNone;
  }
  if (!isExpiresIn(expiresIn)) {
    return Effect.fail(expiryInvalid);
  }
  const count = Number(Str.slice(START, -UNIT_LENGTH)(expiresIn));
  const at = DateTime.add(now, { seconds: count * secondsIn(Str.slice(-UNIT_LENGTH)(expiresIn)) });
  return Effect.succeedSome(isoTimeOf(at));
}

function keyIdOf(params: Params): Effect.Effect<PublicId, Refusal> {
  return Effect.filterOrFail(Effect.succeed(String(params["id"])), isPublicId, () => keyNotFound);
}

export { expiryOf, keyIdOf, keyNameInvalid, keyNotFound, managedAgent, nameTaken, ownedAgent };
