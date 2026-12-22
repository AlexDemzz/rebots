import { Button } from "@rebots/ui/components/button";
import { Kbd } from "@rebots/ui/components/kbd";
import {
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuItem,
  sidebarMenuButtonVariants,
} from "@rebots/ui/components/sidebar";
import { cn } from "@rebots/ui/lib/utils";
import { KeyboardIcon, PanelLeftIcon, SettingsIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { VIEWS } from "@/components/inbox/views";
import { SourceTile } from "@/components/sources/source-tile";
import { WaitingCount } from "@/components/waiting-count";

import { SAMPLE_SOURCES } from "./sample-items";
import type { PreviewState } from "./triage-machine";

// The app's SidebarProvider would take the page's own ⌘B and save its state for the real inbox.
export const PreviewSidebarToggle = ({
  onToggle,
}: {
  onToggle: () => void;
}) => (
  <Button
    variant="ghost"
    size="icon-sm"
    aria-label="Toggle Sidebar"
    onClick={onToggle}
  >
    <PanelLeftIcon />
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
  <SidebarMenuItem>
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
}) => {
  const counts = {
    needs: state.items.length,
    snoozed: state.snoozed,
    waiting: state.answered.length,
    done: 0,
  };
  return (
    <div className="bg-sidebar hidden w-48 flex-none flex-col border-e @4xl:flex">
      <div className="flex min-h-11 items-center justify-between ps-4 pe-2">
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
                badge={
                  view === "needs" && counts.needs ? (
                    <WaitingCount>{counts.needs}</WaitingCount>
                  ) : (
                    counts[view] || null
                  )
                }
              >
                <Icon />
                <span>{label}</span>
              </Row>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel className="-ms-1">Sources</SidebarGroupLabel>
          <SidebarMenu>
            {SAMPLE_SOURCES.map((source) => {
              const open = state.items.filter(
                (item) => item.sourceName === source.name
              ).length;
              return (
                <Row
                  key={source.name}
                  badge={open ? <WaitingCount>{open}</WaitingCount> : null}
                >
                  <SourceTile source={source} size="xs" />
                  <span>{source.name}</span>
                </Row>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
        <SidebarFooter className="mt-auto">
          <SidebarMenu>
            <Row>
              <SettingsIcon />
              <span>Settings</span>
            </Row>
            <Row>
              <KeyboardIcon />
              <span className="flex-1">Shortcuts</span>
              <Kbd>?</Kbd>
            </Row>
          </SidebarMenu>
        </SidebarFooter>
      </div>
    </div>
  );
};
