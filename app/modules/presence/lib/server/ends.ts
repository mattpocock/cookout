import type { Connection, End, SentWith } from "./book.ts";
import type { EndedTokens, TokensEnded } from "../../../identities/server.ts";
import type { Identity, TokenHash } from "../../../identities/index.ts";
import { agentSessionExpired, agentSessionRevoked } from "../../../agent-sessions/index.ts";
import type { OfflineReason } from "../../index.ts";
import { Option } from "effect";
import type { Refusal } from "../../../http/index.ts";
import { THE_COOKOUT } from "../../../identities/server.ts";
import { serverText } from "../../../http/index.ts";

type Cause = TokensEnded["cause"];

const UNAUTHORIZED = 401;

const refusals: Readonly<Record<Cause, Refusal>> = {
  deactivated: {
    code: "token_revoked",
    messageText: serverText("server.presence.deactivated"),
    status: UNAUTHORIZED,
  },
  "key revoked": {
    code: "token_revoked",
    messageText: serverText("server.presence.keyRevoked"),
    status: UNAUTHORIZED,
  },
  left: {
    code: agentSessionRevoked,
    messageText: serverText("server.presence.left"),
    status: UNAUTHORIZED,
  },
  revoked: {
    code: agentSessionRevoked,
    messageText: serverText("server.presence.revoked"),
    status: UNAUTHORIZED,
  },
  rotated: {
    code: "token_revoked",
    messageText: serverText("server.presence.rotated"),
    status: UNAUTHORIZED,
  },
  "session revoked": {
    code: "token_unknown",
    messageText: serverText("server.presence.sessionRevoked"),
    status: UNAUTHORIZED,
  },
};

const reasons: Readonly<Record<Cause, OfflineReason>> = {
  deactivated: "deactivated",
  "key revoked": "session revoked",
  left: "left",
  revoked: "session revoked",
  rotated: "token rotated",
  "session revoked": "session revoked",
};

function refusalFor(cause: Cause): Refusal {
  return refusals[cause];
}

function ownedBy(identity: Identity, by: TokensEnded["by"]): boolean {
  return identity.kind === "agent" && identity.owner === by;
}

function expected(ended: TokensEnded, found: Option.Option<Identity>): boolean {
  return (
    ended.by === THE_COOKOUT ||
    ended.by === ended.identity ||
    Option.exists(found, (identity) => ownedBy(identity, ended.by))
  );
}

function endOfTokens({ ended, found }: { readonly ended: TokensEnded; readonly found: Option.Option<Identity> }): End {
  return { offlineReason: reasons[ended.cause], unexpected: !expected(ended, found) };
}

function refusedEnd({ code }: Refusal): End {
  if (code === agentSessionExpired) {
    return { offlineReason: "session expired", unexpected: true };
  }
  return { offlineReason: "session revoked", unexpected: true };
}

function hashOf(sentWith: SentWith): TokenHash | null {
  if (sentWith.kind === "agent session") {
    return sentWith.hash;
  }
  return null;
}

function credentialOf(sentWith: SentWith): Option.Option<TokenHash> {
  if (sentWith.kind === "agent session") {
    return Option.some(sentWith.hash);
  }
  if (sentWith.kind === "agent key") {
    return Option.some(sentWith.hash);
  }
  return sentWith.loginCredential;
}

function sentWithEnded(tokens: EndedTokens): (connection: Connection) => boolean {
  return ({ sentWith }) => {
    if (tokens.kind === "all") {
      return true;
    }
    if (tokens.kind === "agent session") {
      return hashOf(sentWith) === tokens.hash;
    }
    if (tokens.kind === "agent sessions") {
      return sentWith.kind === "agent session";
    }
    return Option.exists(credentialOf(sentWith), (hash) => tokens.hashes.includes(hash));
  };
}

export { endOfTokens, refusalFor, refusedEnd, sentWithEnded };
