import { IdentityNameSchema } from "../../../identities/server.ts";
import type { LoginAlertEvent } from "../../index.ts";
import { MessageIdSchema } from "../../../messages/server.ts";
import { Schema } from "effect";
import { ServerTextSchema } from "../../../text/server.ts";
import type { TriggerFailure } from "../../../triggers/index.ts";
import { adminActs } from "../../../presence/index.ts";
import { isPublicId } from "../../../logins/index.ts";
import { matchesWire } from "../../../http/index.ts";

const TriggerFailureSchema = matchesWire<TriggerFailure>()(
  Schema.Struct({
    error: Schema.optionalKey(Schema.String),
    errorText: Schema.optionalKey(ServerTextSchema),
    message: MessageIdSchema,
    status: Schema.optionalKey(Schema.Int),
  }),
);

const PublicIdSchema = Schema.String.pipe(Schema.refine(isPublicId, { identifier: "PublicId" }));

const NewSessionSchema = Schema.Struct({
  clientIp: Schema.optionalKey(Schema.String),
  ended: Schema.Boolean,
  kind: Schema.Literal("new session"),
  session: PublicIdSchema,
  sessionKind: Schema.Literals(["web", "cli"]),
  via: Schema.optionalKey(Schema.Literal("login link")),
  where: Schema.String,
  whereText: Schema.optionalKey(ServerTextSchema),
});

const AdminActSchema = Schema.Struct({
  act: Schema.Literals(adminActs),
  admin: Schema.optionalKey(IdentityNameSchema),
  agent: Schema.optionalKey(IdentityNameSchema),
  credential: Schema.optionalKey(PublicIdSchema),
  kind: Schema.Literal("admin act"),
});

const LoginAlertEventSchema = matchesWire<LoginAlertEvent>()(Schema.Union([NewSessionSchema, AdminActSchema]));

export { LoginAlertEventSchema, TriggerFailureSchema };
