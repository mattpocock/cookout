import type { Caller, IdentityChanges } from "./auth.ts";
import { Effect, Schema } from "effect";
import { HttpServerRequest, HttpServerResponse } from "effect/http";
import type { Identity, IdentityName } from "../../index.ts";
import { IdentityResponseSchema, OwnerSchema } from "./wire.ts";
import { announced, requireAdmin } from "./auth.ts";
import { identityNotFound, nameParam } from "./routes.ts";
import type { Refusal } from "../../../http/index.ts";
import type { Route } from "../../../http/server.ts";
import { Storage } from "../../../storage/server.ts";
import type { TransferAgentResult } from "../../../storage/server.ts";
import { identityOwnerPath } from "../../index.ts";
import { ownerNotHuman } from "./create.ts";
import { serverText } from "../../../http/index.ts";

const BAD_REQUEST = 400;
const FORBIDDEN = 403;

const TransferAgentRequestSchema = Schema.Struct({ owner: OwnerSchema });

interface Transfer {
  readonly name: IdentityName;
  readonly owner: IdentityName;
}

function onlyAgentsTransfer(name: IdentityName): Refusal {
  return {
    code: "identity_kind",
    messageText: serverText("server.identities.onlyAgentsTransfer", { name }),
    status: FORBIDDEN,
  };
}

function namespacedTransfer({ name, owner }: Transfer): Refusal {
  return {
    code: "name_not_owned",
    messageText: serverText("server.identities.namespacedTransfer", { name, owner }),
    status: BAD_REQUEST,
  };
}

function transferRefusal(transfer: Transfer, status: Exclude<TransferAgentResult["status"], "transferred">): Refusal {
  const refusals = {
    name_not_owned: () => namespacedTransfer(transfer),
    not_agent: () => onlyAgentsTransfer(transfer.name),
    not_found: () => identityNotFound(transfer.name),
    owner_not_human: () => ownerNotHuman(transfer.owner),
  } as const;
  return refusals[status]();
}

function transferredIdentity(transfer: Transfer, result: TransferAgentResult): Effect.Effect<Identity, Refusal> {
  if (result.status === "transferred") {
    return Effect.succeed(result.identity);
  }
  return Effect.fail(transferRefusal(transfer, result.status));
}

const transferRoute: Route<Caller | Storage | IdentityChanges> = {
  handle: (params) =>
    Effect.gen(function* transferAgentRoute() {
      yield* requireAdmin;
      const name = yield* nameParam(params);
      const { owner } = yield* HttpServerRequest.schemaBodyJson(TransferAgentRequestSchema);
      const storage = yield* Storage;
      const result = yield* storage.transferAgent(name, owner);
      const identity = yield* Effect.flatMap(transferredIdentity({ name, owner }, result), announced);
      return yield* HttpServerResponse.schemaJson(IdentityResponseSchema)({ identity });
    }),
  method: "PUT",
  path: identityOwnerPath,
};

export const transferRoutes: readonly Route<Caller | Storage | IdentityChanges>[] = [transferRoute];
