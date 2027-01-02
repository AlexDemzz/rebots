// What the app's sidebar and its copy on the home page are both made of. The app wraps these in
// links and menus, the home page in rows that lead nowhere.
import { initials } from "@rebots/client/format";
import type { SourceIdentity } from "@rebots/db/inbox-types";
import { Avatar, AvatarFallback } from "@rebots/ui/components/avatar";
import { SidebarGroupLabel } from "@rebots/ui/components/sidebar";
import { IconLayoutGrid, IconSelector } from "@tabler/icons-react";
import type { ReactNode } from "react";

import { SourceTile } from "@/components/sources/source-tile";

import type { VIEWS } from "./inbox/views";
import { NavIcon } from "./nav-icon";

/** The logo starts where the logos below it do, and the last button is centred on the counts. */
export const SidebarBar = ({ children }: { children: ReactNode }) => (
  <div className="window-bar mt-2 flex h-12 flex-none items-center pe-2">
    {children}
  </div>
);

export const ViewLabel = ({
  label,
  icon: Icon,
}: Pick<(typeof VIEWS)[number], "label" | "icon">) => (
  <>
    <NavIcon>
      <Icon />
    </NavIcon>
    <span>{label}</span>
  </>
);

export const BotsHeading = ({
  children,
}: {
  /** What connects a bot. */
  children: ReactNode;
}) => (
  <div className="flex flex-none items-center justify-between ps-2 pe-2.5">
    <SidebarGroupLabel variant="muted">Bots</SidebarGroupLabel>
    {children}
  </div>
);

export const BotLabel = ({ source }: { source: SourceIdentity }) => (
  <>
    <SourceTile source={source} size="xs" />
    <span>{source.name}</span>
  </>
);

export const AllBotsLabel = () => (
  <>
    <NavIcon>
      <IconLayoutGrid />
    </NavIcon>
    <span>All bots</span>
  </>
);

export const AccountLabel = ({ name }: { name: string }) => (
  <>
    <Avatar aria-hidden size="xs">
      <AvatarFallback>{initials(name)}</AvatarFallback>
    </Avatar>
    <span className="me-auto truncate">{name}</span>
    {/* Centred under the other icons at the end of a line. */}
    <IconSelector aria-hidden className="-me-0.5" />
  </>
);
