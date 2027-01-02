import { initials } from "@rebots/client/format";
import type { InboxCounts, SourceListItem } from "@rebots/client/types";
import { Avatar, AvatarFallback } from "@rebots/ui/components/avatar";
import { Button } from "@rebots/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@rebots/ui/components/dropdown-menu";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@rebots/ui/components/resizable";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@rebots/ui/components/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@rebots/ui/components/tooltip";
import { cn } from "@rebots/ui/lib/utils";
import {
  IconLayoutGrid,
  IconPlus,
  IconSearch,
  IconSelector,
  IconSettings,
} from "@tabler/icons-react";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { createResizableController } from "@ui-sdk/react/resizable";
import { useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";

import { SourceTile } from "@/components/sources/source-tile";
import { useModalOpen } from "@/lib/modal-open";
import { paneSize, readSidebarOpen, savePaneSize } from "@/lib/pane-layout";
import { useTRPC } from "@/utils/trpc";

import { AccountMenuItems, useAccount } from "./account-menu";
import { Wordmark } from "./brand/wordmark";
import { GoTo, openGoTo } from "./go-to";
import { VIEWS, shownCount } from "./inbox/views";
import { NavIcon } from "./nav-icon";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { ConnectDialog, openConnect } from "./sources/connect-dialog";
import { UpdateButton } from "./update-button";
import { useNewItemNotifications } from "./use-new-item-notifications";

const sidebarPane = createResizableController();

// How SidebarMenuButton marks the current page; the router knows which one it is.
const ACTIVE = { "data-active": "" };

const useWindowBadge = (count: number | undefined) => {
  useEffect(() => {
    document.title = count ? `(${count}) Re:bots` : "Re:bots";
  }, [count]);
};

/** The logo, where the macOS app's own window buttons don't already stand: beside them it has no room left, and no width here. */
const HomeLink = () => (
  <div className="@container/logo me-auto w-full max-w-[max(0px,7rem-env(titlebar-area-x,0px)*99)]">
    <Link
      to="/inbox"
      search={{ view: "needs" }}
      aria-label="Re:bots, inbox"
      className="outline-ring flex min-h-7 w-fit items-center rounded-md outline-offset-4 focus-visible:outline-2 @max-[1rem]/logo:hidden"
    >
      <Wordmark className="text-xl" />
    </Link>
  </div>
);

/** Who is signed in, as one more row, as far from the bottom as the top bar is from the top. Its menu holds the settings. */
const AccountBar = () => {
  const { name } = useAccount();
  return (
    <SidebarGroup variant="inset" className="mt-1 mb-3 flex-none">
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <SidebarMenuButton
                  variant="muted"
                  aria-label={`${name}, account and settings`}
                />
              }
            >
              <Avatar aria-hidden size="xs">
                <AvatarFallback>{initials(name)}</AvatarFallback>
              </Avatar>
              <span className="me-auto truncate">{name}</span>
              {/* Centred under the other icons at the end of a line. */}
              <IconSelector aria-hidden className="-me-0.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" className="w-56">
              <AccountMenuItems>
                <DropdownMenuItem render={<Link to="/settings" />}>
                  Settings
                </DropdownMenuItem>
              </AccountMenuItems>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  );
};

const ViewsNav = ({ counts }: { counts: InboxCounts | undefined }) => (
  <nav aria-label="Inbox" className="-mt-1 flex-none">
    <SidebarGroup variant="inset">
      <SidebarMenu>
        {VIEWS.map(({ view, label, icon: Icon }) => {
          const count = shownCount(counts, view);
          return (
            <SidebarMenuItem key={view}>
              <SidebarMenuButton
                variant="muted"
                render={
                  <Link
                    to="/inbox"
                    search={{ view, source: undefined }}
                    // Not current while a source is picked.
                    activeOptions={{
                      includeSearch: true,
                      explicitUndefined: true,
                    }}
                    activeProps={ACTIVE}
                  />
                }
              >
                <NavIcon>
                  <Icon />
                </NavIcon>
                <span>{label}</span>
              </SidebarMenuButton>
              {count ? <SidebarMenuBadge>{count}</SidebarMenuBadge> : null}
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  </nav>
);

const BotsHeading = () => (
  <div className="flex flex-none items-center justify-between ps-2 pe-2.5">
    <SidebarGroupLabel variant="muted">Bots</SidebarGroupLabel>
    <Tooltip delay={400}>
      <TooltipTrigger
        render={
          <Button
            variant="ghost-muted"
            size="icon-xs"
            aria-label="Connect a bot"
            onClick={openConnect}
          />
        }
      >
        <IconPlus aria-hidden className="size-4" />
      </TooltipTrigger>
      <TooltipContent>Connect a bot</TooltipContent>
    </Tooltip>
  </div>
);

/** The page that tells how each bot is doing. */
const AllBots = () => (
  <SidebarMenuItem>
    <SidebarMenuButton
      variant="muted"
      render={
        <Link
          to="/sources"
          activeOptions={{ exact: true }}
          activeProps={ACTIVE}
        />
      }
    >
      <NavIcon>
        <IconLayoutGrid />
      </NavIcon>
      <span>All bots</span>
    </SidebarMenuButton>
  </SidebarMenuItem>
);

/** Nothing to manage yet: the one thing to do is a row, in words. */
const NoBots = () => (
  <>
    <SidebarGroupLabel variant="muted" className="mx-2">
      Bots
    </SidebarGroupLabel>
    <SidebarGroup variant="inset" className="-mt-1">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton variant="muted" onClick={openConnect}>
            <NavIcon>
              <IconPlus />
            </NavIcon>
            <span>Connect a bot</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  </>
);

/** The bots scroll alone, so the views stay in reach whatever their number. */
const BotsNav = ({ counts }: { counts: InboxCounts | undefined }) => {
  const trpc = useTRPC();
  const sources = useQuery({
    ...trpc.sources.list.queryOptions(),
    refetchInterval: 15_000,
  });
  return (
    <nav aria-label="Bots" className="mt-2 flex min-h-0 flex-1 flex-col">
      {sources.data?.length === 0 ? (
        <NoBots />
      ) : (
        <>
          <BotsHeading />
          <SidebarContent className="-mt-1 scroll-py-8">
            <SidebarGroup variant="inset">
              <SidebarMenu>
                {sources.data?.map((source) => (
                  <SourceNavItem
                    key={source.id}
                    source={source}
                    count={counts?.bySource[source.id]?.needs}
                  />
                ))}
                {sources.data ? <AllBots /> : null}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </>
      )}
    </nav>
  );
};

const SourceNavItem = ({
  source,
  count,
}: {
  source: SourceListItem;
  count: number | undefined;
}) => {
  const { sourceId } = useParams({ strict: false });
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        variant="muted"
        isActive={sourceId === source.id}
        render={
          <Link
            to="/inbox"
            search={{ view: "needs", source: source.id }}
            activeOptions={{ includeSearch: true }}
            activeProps={ACTIVE}
          />
        }
      >
        <SourceTile source={source} size="xs" />
        <span>{source.name}</span>
      </SidebarMenuButton>
      {count ? <SidebarMenuBadge hideOnHover>{count}</SidebarMenuBadge> : null}
      <SidebarMenuAction
        showOnHover
        aria-label={`${source.name} settings`}
        render={
          <Link to="/sources/$sourceId" params={{ sourceId: source.id }} />
        }
      >
        <IconSettings />
      </SidebarMenuAction>
    </SidebarMenuItem>
  );
};

const AppSidebar = ({ counts }: { counts: InboxCounts | undefined }) => (
  <Sidebar collapsible="none" className="w-full">
    {/* The logo starts where the logos below it do, and the last button ends where the counts do. */}
    <div className="window-bar mt-2 flex h-12 flex-none items-center pe-2">
      <HomeLink />
      <Button
        variant="ghost-muted"
        size="icon-sm"
        aria-label="Go to"
        aria-keyshortcuts="Meta+K Control+K"
        onClick={() => openGoTo()}
      >
        <IconSearch />
      </Button>
      <SidebarTrigger />
    </div>

    <ViewsNav counts={counts} />
    <BotsNav counts={counts} />

    <UpdateButton />
    <AccountBar />
  </Sidebar>
);

const hasSidebar = () => window.matchMedia("(width >= 48rem)").matches;

/** The sidebar and the page, with a handle between them. Dragged shut or toggled, it is the same state. */
const Panes = ({
  sidebar,
  children,
}: {
  sidebar: ReactNode;
  children: ReactNode;
}) => {
  const { open, setOpen } = useSidebar();
  // How the group starts; from there it keeps its own layout.
  const initial = useMemo(
    () => ({ open: readSidebarOpen(), size: paneSize("sidebar", "15rem") }),
    []
  );
  const openSize = useRef(initial.size);

  useEffect(() => {
    if (open !== sidebarPane.isCollapsed("sidebar")) {
      return;
    }
    if (open) {
      sidebarPane.resize("sidebar", openSize.current);
    } else {
      sidebarPane.collapse("sidebar");
    }
  }, [open]);

  return (
    <ResizablePanelGroup
      controller={sidebarPane}
      className="min-h-0 flex-1"
      onLayoutChange={([size]) => {
        // A narrow window hides the sidebar on its own: that is not a choice to remember.
        if (hasSidebar() && open !== size > 0) {
          setOpen(size > 0);
        }
      }}
      onLayoutCommit={([size]) => {
        if (size > 0) {
          openSize.current = size;
          savePaneSize("sidebar", size);
        }
      }}
    >
      <ResizablePanel
        id="sidebar"
        collapsible
        defaultSize={initial.open ? initial.size : 0}
        minSize="14.5rem"
        maxSize="24rem"
        className="max-md:hidden"
      >
        {sidebar}
      </ResizablePanel>
      <ResizableHandle
        bare
        aria-label="Resize the sidebar"
        className={cn("max-md:hidden", !open && "w-0")}
      />
      <ResizablePanel id="page" className="max-md:flex-1!">
        {/* One sheet, lying on the sidebar's tone. A narrow window is all sheet. */}
        <div
          className={cn(
            "flex h-full md:py-2 md:pe-2",
            !open && "md:ps-2 md:[--bar-offset:0.5rem]"
          )}
        >
          <SidebarInset className="min-h-0 min-w-0 overflow-clip">
            {children}
          </SidebarInset>
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
};

export const AppShell = ({ children }: { children: ReactNode }) => {
  const trpc = useTRPC();
  const navigate = useNavigate();
  const counts = useQuery({
    ...trpc.inbox.counts.queryOptions(),
    refetchInterval: 15_000,
  });
  useWindowBadge(counts.data?.needs);
  useNewItemNotifications();

  const hotkeys = { enabled: !useModalOpen() };
  useHotkey(
    ["G", "I"],
    () => navigate({ to: "/inbox", search: { view: "needs" } }),
    hotkeys
  );
  useHotkey(["G", "S"], () => navigate({ to: "/sources" }), hotkeys);
  useHotkey(["G", ","], () => navigate({ to: "/settings" }), hotkeys);

  return (
    <SidebarProvider
      data-safe-top
      data-safe-bottom
      data-full-bleed
      defaultOpen={readSidebarOpen()}
      className="h-dvh min-h-0 flex-col"
    >
      <Panes sidebar={<AppSidebar counts={counts.data} />}>{children}</Panes>
      <ConnectDialog />
      <GoTo />
      <ShortcutsDialog />
    </SidebarProvider>
  );
};
