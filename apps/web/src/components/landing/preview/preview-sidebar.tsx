import { Avatar, AvatarFallback } from "@rebots/ui/components/avatar";
import { Button } from "@rebots/ui/components/button";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuItem,
  sidebarMenuButtonVariants,
} from "@rebots/ui/components/sidebar";
import { cn } from "@rebots/ui/lib/utils";
import {
  IconLayoutGrid,
  IconLayoutSidebar,
  IconPlus,
  IconSelector,
} from "@tabler/icons-react";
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
    aria-label="Toggle sidebar"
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
    <div className="flex h-12 flex-none items-center justify-between ps-4 pe-2">
      <Wordmark className="text-xl" />
      <PreviewSidebarToggle onToggle={onToggle} />
    </div>
    <div
      aria-hidden
      className="pointer-events-none -mt-1 flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <SidebarGroup variant="inset">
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
      <div className="mt-2 flex flex-none items-center justify-between ps-2 pe-3.5">
        <SidebarGroupLabel variant="muted">Bots</SidebarGroupLabel>
        <IconPlus className="text-muted-foreground size-4" />
      </div>
      <SidebarGroup variant="inset" className="-mt-1">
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
          <Row>
            <NavIcon>
              <IconLayoutGrid />
            </NavIcon>
            <span>All bots</span>
          </Row>
        </SidebarMenu>
      </SidebarGroup>
      <SidebarGroup variant="inset" className="mt-auto mb-3">
        <SidebarMenu>
          <Row>
            <Avatar size="xs">
              <AvatarFallback>SR</AvatarFallback>
            </Avatar>
            <span className="me-auto">Sam Rivera</span>
            <IconSelector className="-me-0.5" />
          </Row>
        </SidebarMenu>
      </SidebarGroup>
    </div>
  </div>
);
