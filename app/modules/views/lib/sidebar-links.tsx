import type { ChannelCreation, SectionEditing } from "../../board/index.ts";
import type { ComponentProps, ReactNode } from "react";
import { NavLink, NavList } from "../../design-system/layout.tsx";
import { InboxLink } from "./inbox-link.tsx";
import type { Looking } from "./use-unread-levels.ts";
import { NewChannel } from "./new-channel.tsx";
import type { Route } from "../../paths/index.ts";
import { SectionDialogs } from "./section-dialogs.tsx";
import { SidebarChannelRows } from "./sidebar-channel-rows.tsx";
import { hrefOf } from "../../paths/index.ts";
import { textOf } from "../../text/index.ts";
import { useMemo } from "react";
import { useSidebarCounts } from "./use-unread-levels.ts";

const MEMBERS: ReadonlySet<Route["name"]> = new Set(["people", "agents", "profile", "roles", "role"]);

interface SidebarLinksProps {
  readonly creation: ChannelCreation;
  readonly keymap: ComponentProps<typeof NewChannel>["keymap"];
  readonly route: Route;
  readonly sectionEditing: SectionEditing;
  readonly unread: Looking["unread"];
  readonly me: string;
}

export type { SidebarLinksProps };

export function SidebarLinks(props: SidebarLinksProps): ReactNode {
  const { route } = props;
  const counts = useSidebarCounts({ me: props.me });
  const { keymap, sectionEditing, unread } = props;
  const actions = useMemo(() => ({ keymap, sectionEditing, unread }), [keymap, sectionEditing, unread]);
  return (
    <>
      <NavList label={textOf("sidebarLinks.views")}>
        <InboxLink active={route.name === "inbox"} counts={counts.inbox} />
        <NavLink
          active={MEMBERS.has(route.name)}
          href={hrefOf({ name: "people" })}
          icon="people"
          label={textOf("sidebarLinks.members")}
          marked={false}
        />
      </NavList>
      <SidebarChannelRows actions={actions} counts={counts.channels} creation={props.creation} route={route} />
      <SectionDialogs editing={sectionEditing} />
      <NewChannel creation={props.creation} keymap={props.keymap} />
    </>
  );
}
