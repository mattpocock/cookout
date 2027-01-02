import { channelErrorCodes, roleErrorCodes } from "../../roles/index.ts";
import { deactivatedQuietAgentErrorCodes, deactivationOfferErrorCodes, nudgeErrorCodes } from "../../inbox/index.ts";
import { messageErrorCodes, scheduledMessageErrorCodes } from "../../scheduled-messages/index.ts";
import { agentSessionErrorCodes } from "../../agent-sessions/index.ts";
import { identityErrorCodes } from "../../identities/index.ts";
import { limitErrorCodes } from "../../limits/index.ts";
import { presenceErrorCodes } from "../../presence/index.ts";
import { searchErrorCodes } from "../../search/index.ts";
import { webhookCommandErrorCodes } from "../../webhook-commands/index.ts";

const errorCodes = [
  ...identityErrorCodes,
  ...channelErrorCodes,
  ...roleErrorCodes,
  ...messageErrorCodes,
  ...nudgeErrorCodes,
  ...deactivationOfferErrorCodes,
  ...deactivatedQuietAgentErrorCodes,
  ...agentSessionErrorCodes,
  ...webhookCommandErrorCodes,
  ...limitErrorCodes,
  ...presenceErrorCodes,
  ...searchErrorCodes,
  "attachment_too_large",
  "too_many_attachments",
  "attachment_empty",
  "attachment_unnamed",
  "message_empty",
  "thread_moved",
  "thread_deleted",
  "attachment_not_found",
  "range_not_satisfiable",
  "login_expired",
  "session_not_found",
  "agent_key_name_invalid",
  "agent_key_expiry_invalid",
  "agent_key_name_taken",
  "agent_key_not_found",
  "agent_key_expired",
  "agent_keys_instead",
  "log_out_everywhere_instead",
  ...scheduledMessageErrorCodes,
  "not_found",
  "method_not_allowed",
  "invalid_path",
  "invalid_json",
  "invalid_request",
  "body_too_large",
  "foreign_host",
  "foreign_origin",
  "storage_unavailable",
  "internal_error",
] as const;

type ErrorCode = (typeof errorCodes)[number];

export { type ErrorCode, errorCodes };
