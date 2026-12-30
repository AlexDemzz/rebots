import { Avatar, AvatarFallback } from "@rebots/ui/components/avatar";
import { Button } from "@rebots/ui/components/button";
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuItem,
  sidebarMenuButtonVariants,
} from "@rebots/ui/components/sidebar";
import { cn } from "@rebots/ui/lib/utils";
import { IconLayoutSidebar, IconSettings } from "@tabler/icons-react";
import type { ReactNode } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { VIEWS, shownCount } from "@/components/inbox/views";
import { NavIcon } from "@/components/nav-icon";
import { SourceTile } from "@/components/sources/source-tile";

import { SAMPLE_SOURCES } from "./sample-items";
import { countsOf } from "./triage-machine";
import type { PreviewState } from "./triage-machine";

// The app's SidebarProvider would take the page's own ⌘B and save its state for the real inbox.
export const PreviewSidebarToggle = ({
  onToggle,
}: {
  onToggle: () => void;
}) => (
  <Button
    variant="ghost-muted"
    size="icon-sm"
    aria-label="Toggle Sidebar"
    onClick={onToggle}
  >
    <IconLayoutSidebar />
  </Button>
);

const Row = ({
  active,
  badge,
  children,
}: {
  active?: boolean;
  badge?: ReactNode;
  children: ReactNode;
}) => (
  <SidebarMenuItem className="min-w-0 flex-1">
    <div
      data-active={active ? "" : undefined}
      data-size="default"
      className={cn(sidebarMenuButtonVariants({ variant: "muted" }))}
    >
      {children}
    </div>
    {badge ? <SidebarMenuBadge>{badge}</SidebarMenuBadge> : null}
  </SidebarMenuItem>
);

/** The app's sidebar around the sample asks: its counts follow the answers, its rows lead nowhere. */
export const PreviewSidebar = ({
  state,
  onToggle,
}: {
  state: PreviewState;
  onToggle: () => void;
}) => (
  <div className="bg-sidebar hidden w-48 flex-none flex-col pt-2 @4xl:flex">
    <div className="flex h-12 flex-none items-center justify-between ps-4 pe-2.25">
      <Wordmark className="text-xl" />
      <PreviewSidebarToggle onToggle={onToggle} />
    </div>
    <div
      aria-hidden
      className="pointer-events-none flex min-h-0 flex-1 flex-col gap-2 overflow-hidden"
    >
      <SidebarGroup>
        <SidebarMenu>
          {VIEWS.map(({ view, label, icon: Icon }) => (
            <Row
              key={view}
              active={view === "needs"}
              badge={shownCount(countsOf(state), view) || null}
            >
              <NavIcon>
                <Icon />
              </NavIcon>
              <span>{label}</span>
            </Row>
          ))}
        </SidebarMenu>
      </SidebarGroup>
      <SidebarGroup>
        <SidebarMenu>
          {SAMPLE_SOURCES.map((source) => {
            const open = state.items.filter(
              (item) => item.sourceName === source.name
            ).length;
            return (
              <Row key={source.name} badge={open || null}>
                <SourceTile source={source} size="xs" />
                <span>{source.name}</span>
              </Row>
            );
          })}
        </SidebarMenu>
      </SidebarGroup>
      <div className="mt-auto mb-2 flex h-12 flex-none items-center px-1">
        <SidebarMenu className="flex-row">
          <Row>
            <Avatar size="sm">
              <AvatarFallback>SR</AvatarFallback>
            </Avatar>
            <span className="text-foreground">Sam Rivera</span>
          </Row>
        </SidebarMenu>
        <IconSettings className="text-muted-foreground mx-3 size-4 flex-none" />
      </div>
    </div>
  </div>
);
