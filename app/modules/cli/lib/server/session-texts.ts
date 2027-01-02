import type {
  AgentJoinRequestResponse,
  AgentSessionResponse,
  DenyAgentJoinResponse,
  LeaveResponse,
  ListAgentSessionsResponse,
  ListedAgentSession,
  RevokeAgentSessionResponse,
} from "../../../agent-sessions/index.ts";
import type {
  AgentKeyView,
  CreateAgentKeyResponse,
  ListAgentKeysResponse,
  ListSessionsResponse,
  LogOutEverywhereCounts,
  LogOutEverywhereResponse,
  LoginRequestResponse,
  RevokeSessionResponse,
  SessionView,
} from "../../../logins/index.ts";
import { Array as Arr, Option } from "effect";
import { counted, table, timeText } from "./text-shapes.ts";
import type { IsoTime } from "../../../time/index.ts";

interface LoggedOut {
  readonly loggedOut: boolean;
  readonly message?: string;
  readonly revoked?: boolean;
  readonly url: string;
}

interface Revoked extends RevokeSessionResponse {
  readonly loggedOut: boolean;
  readonly url: string;
}

type LogoutAnswer = LoggedOut | LogOutEverywhereResponse;

type IdentitySessions =
  | ListAgentSessionsResponse
  | ListSessionsResponse
  | RevokeAgentSessionResponse
  | RevokeSessionResponse;

function timeOr(time: IsoTime | undefined, none: string): string {
  return Option.match(Option.fromUndefinedOr(time), { onNone: () => none, onSome: timeText });
}

function madeByText({ madeBy }: SessionView): string {
  return Option.match(Option.fromUndefinedOr(madeBy), {
    onNone: () => "",
    onSome: ({ kind, where = kind }) => where,
  });
}

function currentText({ current }: SessionView): string {
  if (current) {
    return "this one";
  }
  return "";
}

function sessionsText({ sessions }: ListSessionsResponse): string {
  return table<SessionView>({
    columns: [
      { cell: ({ id }) => id, header: "ID" },
      { cell: ({ kind }) => kind, header: "KIND" },
      { cell: ({ where }) => where, header: "WHERE" },
      { cell: ({ madeAt }) => timeText(madeAt), header: "MADE" },
      { cell: ({ lastUsedAt }) => timeText(lastUsedAt), header: "LAST USED" },
      { cell: ({ expiresAt }) => timeText(expiresAt), header: "EXPIRES" },
      { cell: madeByText, header: "APPROVED BY" },
      { cell: currentText, header: "CURRENT" },
    ],
    empty: "No live sessions.",
    rows: sessions,
  });
}

function agentSessionsText({ agentSessions }: ListAgentSessionsResponse): string {
  return table<ListedAgentSession>({
    columns: [
      { cell: ({ issuedAt }) => timeText(issuedAt), header: "JOINED" },
      { cell: ({ lastUsedAt }) => timeOr(lastUsedAt, "never"), header: "LAST USED" },
      { cell: ({ expiresAt }) => timeText(expiresAt), header: "EXPIRES" },
      { cell: ({ host = "" }) => host, header: "HOST" },
      { cell: ({ sessionUrl = "" }) => sessionUrl, header: "SESSION URL" },
    ],
    empty: "No live agent session.",
    rows: agentSessions,
  });
}

function endedText({ ended }: RevokeSessionResponse): string {
  return `Ended ${counted({ count: ended, many: "sessions", one: "session" })}.`;
}

function revokedText(revoked: Revoked): string {
  if (revoked.loggedOut) {
    return `${endedText(revoked)} This machine is logged out of ${revoked.url}.`;
  }
  return endedText(revoked);
}

function agentSessionRevokedText({ revoked }: RevokeAgentSessionResponse): string {
  if (revoked) {
    return "Revoked its agent session.";
  }
  return "It had no live agent session to revoke.";
}

function identitySessionsText(answer: IdentitySessions): string {
  if ("sessions" in answer) {
    return sessionsText(answer);
  }
  if ("agentSessions" in answer) {
    return agentSessionsText(answer);
  }
  if ("ended" in answer) {
    return endedText(answer);
  }
  return agentSessionRevokedText(answer);
}

function countsText({ agentSessions, joinCodes, sessions }: LogOutEverywhereCounts): string {
  return `${String(sessions)} sessions, ${String(agentSessions)} agent sessions and ${String(joinCodes)} join codes`;
}

function logoutText(answer: LogoutAnswer): string {
  if ("ended" in answer) {
    return `Logged out everywhere but this machine: ended ${countsText(answer.ended)}.`;
  }
  const { message = `Logged out of ${answer.url}.`, revoked = true } = answer;
  if (revoked) {
    return message;
  }
  return `${message} The board didn't revoke the Login, so end its session in Settings if it is still listed there.`;
}

function joinedText({ created, expiresAt, identity }: Omit<AgentSessionResponse, "agentSessionToken">): string {
  const how = Option.getOrElse(
    Option.liftPredicate("Created and joined", () => created),
    () => "Joined",
  );
  return `${how} as @${identity}, until ${timeText(expiresAt)} if unused.`;
}

function leftText(_left: LeaveResponse): string {
  return "Left: the agent session token is revoked.";
}

function approvedJoinText({ agentJoinRequest: { host, joins } }: AgentJoinRequestResponse): string {
  return `Approved: ${host} joins as @${joins}.`;
}

function deniedJoinText({ userCode }: DenyAgentJoinResponse): string {
  return `Dismissed the join request ${userCode}.`;
}

function approvedLoginText({ loginRequest: { host } }: LoginRequestResponse): string {
  return `Approved: ${host} logs in as you.`;
}

function agentKeyText({ agentKey, token }: CreateAgentKeyResponse): string {
  const until = timeOr(agentKey.expiresAt, "revoked");
  return Arr.join(
    [
      `Created the key ${agentKey.name} (${agentKey.id}), which works until ${until}.`,
      `Its secret, shown this once, to set as the agent's COOKOUT_TOKEN: ${token}`,
    ],
    "\n",
  );
}

function agentKeysText({ agentKeys }: ListAgentKeysResponse): string {
  return table<AgentKeyView>({
    columns: [
      { cell: ({ id }) => id, header: "ID" },
      { cell: ({ name }) => name, header: "NAME" },
      { cell: ({ madeAt }) => timeText(madeAt), header: "MADE" },
      { cell: ({ lastUsedAt }) => timeOr(lastUsedAt, "never"), header: "LAST USED" },
      { cell: ({ expiresAt }) => timeOr(expiresAt, "never"), header: "EXPIRES" },
    ],
    empty: "No live keys.",
    rows: agentKeys,
  });
}

function revokedKeyText({ ended }: RevokeSessionResponse): string {
  return `Revoked the key: ended ${counted({ count: ended, many: "credentials", one: "credential" })}, the key's own included.`;
}

export {
  type IdentitySessions,
  type LoggedOut,
  type LogoutAnswer,
  type Revoked,
  agentKeyText,
  agentKeysText,
  approvedJoinText,
  approvedLoginText,
  countsText,
  deniedJoinText,
  identitySessionsText,
  joinedText,
  leftText,
  logoutText,
  revokedKeyText,
  revokedText,
  sessionsText,
};
