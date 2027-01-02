import type { IdentityName } from "../../../identities/index.ts";
import type { IsoTime } from "../../../time/index.ts";
import type { Refusal } from "../../../http/index.ts";
import { serverText } from "../../../http/index.ts";

interface Live {
  readonly identity: IdentityName;
  readonly expiresAt: IsoTime;
}

interface WrongIdentity {
  readonly caller: IdentityName;
  readonly asked: IdentityName;
}

const BAD_REQUEST = 400;
const FORBIDDEN = 403;
const NOT_FOUND = 404;
const CONFLICT = 409;

function notYourIdentity({ asked, caller }: WrongIdentity): Refusal {
  return {
    code: "not_your_identity",
    messageText: serverText("server.agentSessions.notYourIdentity", { asked, caller }),
    status: FORBIDDEN,
  };
}

function onlyAgentsJoin(identity: IdentityName): Refusal {
  return {
    code: "identity_kind",
    messageText: serverText("server.agentSessions.onlyAgentsJoin", { identity }),
    status: FORBIDDEN,
  };
}

function joinNotOwned(name: IdentityName): Refusal {
  return {
    code: "not_owner",
    messageText: serverText("server.agentSessions.joinNotOwned", { name }),
    status: FORBIDDEN,
  };
}

function notBroughtIn(name: IdentityName): Refusal {
  return {
    code: "not_brought_in",
    messageText: serverText("server.agentSessions.notBroughtIn", { name }),
    status: FORBIDDEN,
  };
}

function agentNotFound(name: IdentityName): Refusal {
  return {
    code: "agent_not_found",
    messageText: serverText("server.agentSessions.agentNotFound", { name }),
    status: NOT_FOUND,
  };
}

function identityDeactivated(name: IdentityName): Refusal {
  return {
    code: "identity_deactivated",
    messageText: serverText("server.agentSessions.identityDeactivated", { name }),
    status: CONFLICT,
  };
}

function agentSessionLive({ expiresAt, identity }: Live): Refusal {
  return {
    code: "agent_session_live",
    details: { expiresAt },
    messageText: serverText("server.agentSessions.agentSessionLive", { expiresAt, identity }),
    status: CONFLICT,
  };
}

function idleExpiryTooLong(maxIdleExpiry: string): Refusal {
  return {
    code: "idle_expiry_too_long",
    details: { maxIdleExpiry },
    messageText: serverText("server.agentSessions.idleExpiryTooLong", { maxIdleExpiry }),
    status: BAD_REQUEST,
  };
}

function displayNameRequired(name: IdentityName): Refusal {
  return {
    code: "display_name_required",
    messageText: serverText("server.agentSessions.joinDisplayName", { name }),
    status: BAD_REQUEST,
  };
}

function displayNameOnExistingAgent(name: IdentityName): Refusal {
  return {
    code: "display_name_on_existing_agent",
    messageText: serverText("server.agentSessions.displayNameOnExistingAgent", { name }),
    status: BAD_REQUEST,
  };
}

const agentSessionRequired: Refusal = {
  code: "agent_session_required",
  messageText: serverText("server.agentSessions.agentSessionRequired"),
  status: BAD_REQUEST,
};

export {
  agentNotFound,
  agentSessionLive,
  agentSessionRequired,
  displayNameOnExistingAgent,
  displayNameRequired,
  identityDeactivated,
  idleExpiryTooLong,
  joinNotOwned,
  notBroughtIn,
  notYourIdentity,
  onlyAgentsJoin,
};

export { withParent } from "./parent.ts";

export { noReplyRefused, refuseNoReply } from "../../../identities/server.ts";
