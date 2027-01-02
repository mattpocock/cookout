import { Array as Arr, Option } from "effect";
import type { Identity, IdentityResponse, IdentityWithLoginLinkResponse } from "../../../identities/index.ts";
import { fields, shown, table, timeText } from "./text-shapes.ts";
import type { Presence } from "../../../presence/index.ts";
import type { TriggerResponse } from "../../../triggers/index.ts";
import { linkText } from "./link-text.ts";

type Shown = Identity & {
  readonly handles?: readonly string[];
  readonly presence?: Presence;
  readonly roles?: readonly string[];
};

function kindText(identity: Identity): string {
  if (identity.kind === "agent") {
    return `agent, owned by ${identity.owner}`;
  }
  if (identity.admin) {
    return "human, admin";
  }
  return "human";
}

function offlineSince({ lastSeenAt }: Presence): string {
  return Option.match(Option.fromUndefinedOr(lastSeenAt), {
    onNone: () => "offline",
    onSome: (at) => `offline, last seen ${timeText(at)}`,
  });
}

function presenceText(presence: Presence): string {
  if (presence.online) {
    return "online";
  }
  return offlineSince(presence);
}

function whereabouts({ deactivated, presence }: Shown): Option.Option<string> {
  if (deactivated === true) {
    return Option.some("deactivated");
  }
  return Option.map(Option.fromUndefinedOr(presence), presenceText);
}

function descriptionOf(identity: Identity): Option.Option<string> {
  if (identity.kind === "agent") {
    return Option.fromUndefinedOr(identity.description);
  }
  return Option.none();
}

function listed(names: readonly string[] | undefined, mark: string): Option.Option<string> {
  return Option.map(Option.filter(Option.fromUndefinedOr(names), Arr.isReadonlyArrayNonEmpty), (some) =>
    Arr.join(
      Arr.map(some, (name) => `${mark}${name}`),
      ", ",
    ),
  );
}

function orBlank(text: Option.Option<string>): string {
  return Option.getOrElse(text, () => "");
}

function identitiesText({ identities }: { readonly identities: readonly Shown[] }): string {
  return table<Shown>({
    columns: [
      { cell: ({ name }) => `@${name}`, header: "NAME" },
      { cell: ({ displayName = "" }) => displayName, header: "DISPLAY NAME" },
      { cell: kindText, header: "KIND" },
      { cell: (identity) => orBlank(whereabouts(identity)), header: "PRESENCE" },
      { cell: (identity) => orBlank(descriptionOf(identity)), header: "DESCRIPTION" },
    ],
    empty: "No identities.",
    rows: identities,
  });
}

function identityText({ identity }: { readonly identity: Shown }): string {
  return fields([
    ["Name", shown(`@${identity.name}`)],
    ["Display name", Option.fromUndefinedOr(identity.displayName)],
    ["Kind", shown(kindText(identity))],
    ["Description", descriptionOf(identity)],
    ["Presence", whereabouts(identity)],
    ["Handles", listed(identity.handles, "/")],
    ["Roles", listed(identity.roles, "@")],
    ["Created", shown(timeText(identity.createdAt))],
  ]);
}

function identityChanged(said: (name: string) => string): (changed: IdentityResponse) => string {
  return ({ identity }) => said(`@${identity.name}`);
}

function createdIdentityText(created: IdentityResponse | IdentityWithLoginLinkResponse): string {
  const { identity } = created;
  const made = `Created @${identity.name} (${kindText(identity)}).`;
  if ("loginLink" in created) {
    return `${made}\n${linkText("Login link")(created.loginLink)}`;
  }
  return made;
}

function displayNameText({ identity }: IdentityResponse): string {
  return Option.match(Option.fromUndefinedOr(identity.displayName), {
    onNone: () => `@${identity.name} has no display name now.`,
    onSome: (displayName) => `@${identity.name} is shown as ${displayName}.`,
  });
}

function descriptionText({ identity }: IdentityResponse): string {
  return Option.match(descriptionOf(identity), {
    onNone: () => `@${identity.name} has no description now.`,
    onSome: (description) => `@${identity.name} is described as: ${description}`,
  });
}

type Trigger = NonNullable<TriggerResponse["trigger"]>;
type LastResult = NonNullable<Trigger["lastResult"]>;

function wentHow({ error, ok, skipped, status }: LastResult): string {
  const outcome = Option.getOrElse(
    Option.liftPredicate("succeeded", () => ok),
    () => "failed",
  );
  const details = Arr.getSomes([
    Option.map(Option.fromUndefinedOr(status), (code) => `HTTP ${String(code)}`),
    Option.fromUndefinedOr(error),
  ]);
  return Option.match(Option.fromUndefinedOr(skipped), {
    onNone: () => Arr.join([outcome, ...details], ", "),
    onSome: (why) => `skipped, ${why}`,
  });
}

function triggerText({ trigger }: TriggerResponse): string {
  if (trigger === null) {
    return "No trigger URL.";
  }
  return fields([
    ["Trigger URL", shown(trigger.url)],
    ["Headers", listed(trigger.headerNames, "")],
    [
      "Last call",
      Option.map(Option.fromUndefinedOr(trigger.lastResult), (last) => `${timeText(last.at)}, ${wentHow(last)}`),
    ],
  ]);
}

export {
  identityChanged,
  createdIdentityText,
  descriptionText,
  displayNameText,
  identitiesText,
  identityText,
  kindText,
  triggerText,
};
