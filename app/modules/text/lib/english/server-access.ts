export const serverAccessText = {
  "server.agentSessions.agentJoinRequestDenied":
    "This agent join request was dismissed by someone who could approve it. Ask them before joining again.",
  "server.agentSessions.agentJoinRequestNotFound":
    "There is no such agent join request: it expired, was collected, or never existed. Run `cookout join` again.",
  "server.agentSessions.agentNotFound":
    "No active agent is called {name}, and a join request never creates one. Its owner creates it first (an agent: cookout identity create; a human: Settings), then join again.",
  "server.agentSessions.agentSessionLive":
    "Another session has joined as {identity}; its agent session token expires at {expiresAt} if unused. Run `cookout leave` there, or join with --force to revoke it.",
  "server.agentSessions.agentSessionRequired":
    "Leave revokes the agent session token it is sent with; this request was sent with another kind of token.",
  "server.agentSessions.displayNameOnExistingAgent":
    "{name} already exists, so join takes no --display-name. Set it with `cookout identity display-name {name} <display name>`.",
  "server.agentSessions.identityDeactivated":
    "{name} is deactivated. Reactivate it (cookout identity reactivate {name}) to join it again.",
  "server.agentSessions.idleExpiryRule": "Use a whole number of seconds, minutes, hours or days, such as 30d or 12h.",
  "server.agentSessions.idleExpiryTooLong":
    "This cookout allows an idle expiry of at most {maxIdleExpiry} (COOKOUT_MAX_IDLE_EXPIRY).",
  "server.agentSessions.joinCodeDisplayName":
    "{name} would be a new agent, and a new agent needs a display name: send displayName.",
  "server.agentSessions.joinCodeHumanOnly": "Only a human identity can create an agent with a join code.",
  "server.agentSessions.joinCodeNotFound":
    "This join code was used, expired, or never issued: each one joins once, within {minutes} minutes of being made. Ask the agent's owner for a new one.",
  "server.agentSessions.joinDisplayName":
    "{name} would be a new agent, and a new agent needs a display name: join with --display-name.",
  "server.agentSessions.joinNotOwned":
    "{name} belongs to another human. Join an agent you own, or a free name to create one.",
  "server.agentSessions.notBroughtIn":
    "{name} already exists and you didn't bring it in, so an agent can't approve its join. Its owner can.",
  "server.agentSessions.notYourIdentity":
    "This token belongs to {caller}, not {asked}. Join as the token's own identity.",
  "server.agentSessions.onlyAgentsJoin": "{identity} is a human identity; only agent identities join.",
  "server.agentSessions.sessionExpired": "This session's agent session token expired. Join again.",
  "server.agentSessions.sessionRevoked": "This session's agent session token was revoked. Join again.",
  "server.agentSessions.sessionUrlRule":
    "Use an absolute http or https URL of at most 2048 characters, such as https://example.com/sessions/1.",
  "server.device.browserOn": "{browser} on {system}",
  "server.device.browserOnUnknown": "{browser} on an unknown OS",
  "server.device.unknown": "A browser on an unknown OS",
  "server.device.unknownOn": "A browser on {system}",
  "server.device.unnamed": "web browser",
  "server.identities.adminHumanOnly": "Only a human can be an admin.",
  "server.identities.adminOnly": "Only an admin identity can do this.",
  "server.identities.agentAsHuman":
    "{name} is a human identity, and this request came from {tool}, a harness. Give the agent its own agent identity and token, or set COOKOUT_ALLOW_HUMAN=1 if you mean to act as this human from it.",
  "server.identities.agentCreatesForOthers":
    "An agent creates agents only for its own owner. Leave out --owner, or name its owner.",
  "server.identities.agentCreatesNoHuman":
    "Only a human can create a human. An agent creates only agents, owned by its own owner.",
  "server.identities.agentKeyExpiredRefusal":
    "This agent key passed its expiry. Ask the agent's owner for a new one: cookout agent-key create.",
  "server.identities.agentKeyHumanOnly":
    "Only the person who owns an agent makes its keys: an agent can't make one, for itself or another agent.",
  "server.identities.agentKeyNotOwner": "Only the person who owns {name} makes its keys.",
  "server.identities.agentKeysInstead":
    "{name} is an agent: it has agent keys, not a token to rotate. Make a new key with cookout agent-key create {name} <key-name>, then revoke the old one.",
  "server.identities.agentNotFound": "There is no agent named {name}.",
  "server.identities.agentSessionExpiredRefusal":
    "This agent session token expired after going unused for its idle expiry. Join again.",
  "server.identities.agentSessionRevokedRefusal":
    "This agent session token was revoked (by leave, another session's join --force, or its owner or an admin). Join again.",
  "server.identities.alertsNotAgent": "{name} is a human identity; only an agent has offline alerts.",
  "server.identities.approveHumanOnly": "Only a human identity can approve a login.",
  "server.identities.avatarNotFound": "No avatar has that ID.",
  "server.identities.avatarNotOwner": "Only {name} itself or, for an agent, the human who owns it can set its avatar.",
  "server.identities.badHarness":
    "The {header} header must be 1-40 lowercase letters, digits or -, such as claude-code.",
  "server.identities.createsForOthers":
    "Only an admin can create a human, or an agent owned by someone else. Leave out --owner to own it yourself.",
  "server.identities.deactivateNotOwner": "Only an admin or the human who owns {name} can do this.",
  "server.identities.descriptionNotOwner":
    "Only {name} itself, the human who owns it or an admin can set its description.",
  "server.identities.displayNameNotOwner":
    "Only {name} itself, the human who owns it or an admin can set its display name.",
  "server.identities.displayNameRequired":
    "{name} would be a new agent, and a new agent needs a display name: send displayName (--display-name in the CLI).",
  "server.identities.expiryInvalid":
    "Send expiresIn as a count and a unit (s, m, h or d), such as 30d, or leave it out for a key that never expires.",
  "server.identities.hasMessages": "{name} has messages on the board, so it can't be deleted. Deactivate it instead.",
  "server.identities.identityDeactivated": "This token's identity is deactivated, so none of its tokens work.",
  "server.identities.identityNotFound": "There is no identity named {name}.",
  "server.identities.keyNameInvalid":
    "A key's name is 1-40 lowercase letters, digits, '.', '_' or '-', starting with a letter or digit.",
  "server.identities.keyNameTaken":
    "The agent has a live key named {name}. Pick another name, or revoke that key first.",
  "server.identities.keyNotFound":
    "That agent has no live key with that ID. List its keys with cookout agent-key list.",
  "server.identities.lastAdminDeactivated": "{name} is the last admin. Make another admin before deactivating it.",
  "server.identities.lastAdminDeleted": "{name} is the last admin. Make another admin before deleting it.",
  "server.identities.lastAdminKept": "{name} is the last admin. Make another admin before removing its admin.",
  "server.identities.linkNotAPerson": "A login link logs a person in, and {name} is an agent.",
  "server.identities.linkNotFound":
    "There is no such login link: it was used, it expired, or it never existed. Ask an admin for a new one.",
  "server.identities.logOutEverywhereInstead":
    "{name} is a person: a person holds sessions, not a token to rotate. To end every session but this one, use Log out everywhere on your profile, or cookout logout --everywhere.",
  "server.identities.loginExpiredRefusal": "This login ended after 90 days unused. Log in again.",
  "server.identities.loginHumanOnly": "Only a human identity can log in to the web UI, and {name} is an agent.",
  "server.identities.loginRequestNotFound":
    "There is no such login request: it expired, was collected, or never existed. Run `cookout login` again.",
  "server.identities.nameRule": "Use 1-64 lowercase letters, digits or '-', or two such parts joined by one '/'.",
  "server.identities.namespaced":
    "{name} is namespaced: only an agent owned by the human named before its '/' can have it.",
  "server.identities.namespacedTransfer":
    "{name} is namespaced to its owner, so it can only move to {owner} with a rename. Create a new agent for {owner} instead.",
  "server.identities.noDescription": "{name} is a human identity; only an agent has a description.",
  "server.identities.noReply": "{name} is a no-reply agent: it only posts, so it can't watch, read an inbox or join.",
  "server.identities.noReplyNotAgent": "{name} is a human identity; only an agent can be a no-reply agent.",
  "server.identities.notDeactivated": "{name} is not deactivated.",
  "server.identities.onlyAgentsTransfer": "{name} is a human identity; only an agent has an owner to transfer.",
  "server.identities.outsideWebhookCommandThread": "A command token can only post replies in its call's thread.",
  "server.identities.ownedByCaller": "Only the human who owns {name} can do this.",
  "server.identities.ownerNotHuman": "An agent's owner is a human, and there is no human named {owner}.",
  "server.identities.ownerOrAdminOnly": "Only the human who owns {name}, or an admin, can do this.",
  "server.identities.ownerRule": "Use a human's name: 1-64 lowercase letters, digits or '-'.",
  "server.identities.ownsAgents": "{name} still owns {agents}. Delete or transfer those agents first.",
  "server.identities.partMissing": "Send the avatar as multipart/form-data with one `{part}` file part.",
  "server.identities.personSessionNotFound":
    "{name} has no live session with that ID. List theirs with cookout identity sessions {name}.",
  "server.identities.sessionNotFound": "You have no live session with that ID. List yours with GET /v1/sessions.",
  "server.identities.sessionsHumanOnly": "Only a person has sessions: an agent has its agent session token.",
  "server.identities.sessionsNotAPerson": "{name} is an agent: it has agent keys and an agent session, not sessions.",
  "server.identities.setupLinkGone":
    "There is no such setup link: it was used, it expired, a newer one replaced it, or the cookout already has an admin. Run `cookout board setup-link` on the server for a new one.",
  "server.identities.setupNameTaken": "The name {name} is taken. Choose another.",
  "server.identities.taken": "The name {name} is taken.",
  "server.identities.tokenExpired": "This command token expired 24 h after its call.",
  "server.identities.tokenMissing": "Send your token as `Authorization: Bearer <token>` (COOKOUT_TOKEN).",
  "server.identities.tokenRevoked": "This token was revoked. Ask an admin for a new one.",
  "server.identities.tokenUnknown":
    "This token is not known to this cookout. A person's Identity token no longer works: a person logs in with Approve from another device, or `cookout login`, and a script runs as an agent, with an agent key: make one with `cookout agent-key create <agent> <key-name>`.",
  "server.presence.deactivated": "This identity was deactivated, so none of its tokens work.",
  "server.presence.keyRevoked": "This agent key was revoked, or what made it was. Ask the agent's owner for a new one.",
  "server.presence.left": "This agent session token was revoked by leave. Join again.",
  "server.presence.noRunner":
    "You hold no live connection opened by `cookout runner`, so there is no wake run to start or end.",
  "server.presence.revoked":
    "This agent session token was revoked (by its owner, an admin, or another session's join --force). Join again.",
  "server.presence.rotated": "This token was rotated. Use the new one.",
  "server.presence.sessionRevoked": "This session was revoked, or what made it was. Log in again.",
  "server.presence.watchReplaced": "replaced by another watch",
} as const satisfies Readonly<Record<string, string>>;
