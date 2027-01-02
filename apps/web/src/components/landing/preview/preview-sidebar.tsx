import { Button } from "@rebots/ui/components/button";
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuItem,
  sidebarMenuButtonVariants,
} from "@rebots/ui/components/sidebar";
import { cn } from "@rebots/ui/lib/utils";
import { IconLayoutSidebar, IconPlus, IconSearch } from "@tabler/icons-react";
import type { ReactNode } from "react";

import { BarWordmark } from "@/components/brand/wordmark";
import { VIEWS, shownCount } from "@/components/inbox/views";
import {
  AccountLabel,
  AllBotsLabel,
  BotLabel,
  BotsHeading,
  SidebarBar,
  ViewLabel,
} from "@/components/sidebar-parts";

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

/** The place and the look of a button of the app that does nothing here. */
const Inert = ({
  small,
  children,
}: {
  small?: boolean;
  children: ReactNode;
}) => (
  <span
    aria-hidden
    className={cn(
      "text-muted-foreground grid place-items-center [&_svg]:size-4",
      small ? "size-6" : "size-7"
    )}
  >
    {children}
  </span>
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
  <div className="bg-sidebar hidden w-48 flex-none flex-col @4xl:flex">
    <SidebarBar>
      <span className="me-auto flex">
        <BarWordmark />
      </span>
      <Inert>
        <IconSearch />
      </Inert>
      <PreviewSidebarToggle onToggle={onToggle} />
    </SidebarBar>
    <div
      aria-hidden
      className="pointer-events-none -mt-1 flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <SidebarGroup variant="inset">
        <SidebarMenu>
          {VIEWS.map(({ view, label, icon }) => (
            <Row
              key={view}
              active={view === "needs"}
              badge={shownCount(countsOf(state), view) || null}
            >
              <ViewLabel label={label} icon={icon} />
            </Row>
          ))}
        </SidebarMenu>
      </SidebarGroup>
      <div className="mt-2">
        <BotsHeading>
          <Inert small>
            <IconPlus />
          </Inert>
        </BotsHeading>
      </div>
      <SidebarGroup variant="inset" className="-mt-1">
        <SidebarMenu>
          {SAMPLE_SOURCES.map((source) => (
            <Row
              key={source.name}
              badge={
                state.items.filter((item) => item.sourceName === source.name)
                  .length || null
              }
            >
              <BotLabel source={source} />
            </Row>
          ))}
          <Row>
            <AllBotsLabel />
          </Row>
        </SidebarMenu>
      </SidebarGroup>
      <SidebarGroup variant="inset" className="mt-auto mb-3">
        <SidebarMenu>
          <Row>
            <AccountLabel name="Sam Rivera" />
          </Row>
        </SidebarMenu>
      </SidebarGroup>
    </div>
  </div>
);
