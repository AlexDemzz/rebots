import { Button } from "@rebots/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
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
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupLabel,
  SidebarHeader,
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
import { cn } from "@rebots/ui/lib/utils";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useQuery } from "@tanstack/react-query";
import {
  Link,
  useNavigate,
  useParams,
  useSearch,
} from "@tanstack/react-router";
import { createResizableController } from "@ui-sdk/react/resizable";
import {
  CheckCheckIcon,
  ClockIcon,
  EllipsisIcon,
  HourglassIcon,
  InboxIcon,
  PlugIcon,
  PlusIcon,
  SettingsIcon,
  Trash2Icon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { authClient } from "@/lib/auth-client";
import { useModalOpen } from "@/lib/modal-open";
import { paneSize, readSidebarOpen, savePaneSize } from "@/lib/pane-layout";
import { useTRPC } from "@/utils/trpc";

import { Wordmark } from "./brand/wordmark";
import type { InboxView, SourceListItem } from "./inbox/types";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { ConnectDialog, openConnect } from "./sources/connect-dialog";
import { DisconnectDialog } from "./sources/disconnect-dialog";
import { useNewItemNotifications } from "./use-new-item-notifications";
import { WaitingCount } from "./waiting-count";

const VIEWS = [
  { view: "needs", label: "Needs you", short: "Needs you", icon: InboxIcon },
  { view: "snoozed", label: "Snoozed", short: "Snoozed", icon: ClockIcon },
  {
    view: "waiting",
    label: "Waiting on bots",
    short: "Waiting",
    icon: HourglassIcon,
  },
  { view: "done", label: "Done", short: "Done", icon: CheckCheckIcon },
] as const;

const sidebarPane = createResizableController();

// How SidebarMenuButton marks the current page; the router knows which one it is.
const ACTIVE = { "data-active": "" };

const useWindowBadge = (count: number | undefined) => {
  useEffect(() => {
    document.title = count ? `(${count}) Re:bots` : "Re:bots";
  }, [count]);
};

type Counts = Record<InboxView, number> | undefined;

const ViewCount = ({
  view,
  count,
}: {
  view: InboxView;
  count: number | undefined;
}) => {
  if (!count) {
    return null;
  }
  return view === "needs" ? (
    <WaitingCount>{count}</WaitingCount>
  ) : (
    <span className="tabular-nums">{count}</span>
  );
};

const AccountMenuItems = () => {
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>{session?.user.email}</DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        variant="destructive"
        onSelect={() =>
          authClient.signOut({
            fetchOptions: { onSuccess: () => navigate({ to: "/login" }) },
          })
        }
      >
        Sign out
      </DropdownMenuItem>
    </DropdownMenuGroup>
  );
};

const UserMenu = () => {
  const { data: session } = authClient.useSession();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<SidebarMenuButton variant="muted" />}>
        <span>{session?.user.name || session?.user.email || "Account"}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" className="w-56">
        <AccountMenuItems />
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const MobileNav = ({ counts }: { counts: Counts }) => (
  <header data-safe-top className="border-b md:hidden">
    <div className="window-bar flex min-h-11 items-center gap-2 pe-4">
      <Link to="/inbox" search={{ view: "needs" }} className="me-auto flex">
        <Wordmark className="text-xl" />
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon" aria-label="More" />}
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuItem render={<Link to="/sources" />}>
              Sources
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openConnect()}>
              Connect a platform
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link to="/settings" />}>
              Settings
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <AccountMenuItems />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <nav
      aria-label="Inbox"
      className="grid grid-cols-4 gap-1 px-2 pb-2 text-center"
    >
      {VIEWS.map(({ view, short }) => (
        <Link
          key={view}
          to="/inbox"
          search={{ view }}
          activeOptions={{ includeSearch: true }}
          className="text-muted-foreground data-[status=active]:bg-accent data-[status=active]:text-foreground focus-visible:ring-ring/50 flex min-h-9 items-center justify-center gap-1 rounded-xl text-xs outline-none focus-visible:ring-3"
        >
          {short}
          <ViewCount view={view} count={counts?.[view]} />
        </Link>
      ))}
    </nav>
  </header>
);

const SourcesNav = () => {
  const trpc = useTRPC();
  const sources = useQuery({
    ...trpc.sources.list.queryOptions(),
    refetchInterval: 15_000,
  });
  return (
    <nav aria-label="Sources">
      <SidebarGroup>
        <SidebarGroupLabel className="-ms-1" render={<Link to="/sources" />}>
          Sources
        </SidebarGroupLabel>
        <SidebarGroupAction
          aria-label="Connect a platform"
          onClick={() => openConnect()}
        >
          <PlusIcon />
        </SidebarGroupAction>
        <SidebarMenu>
          {sources.data?.map((source) => (
            <SourceNavItem key={source.id} source={source} />
          ))}
        </SidebarMenu>
      </SidebarGroup>
    </nav>
  );
};

const SourceNavItem = ({ source }: { source: SourceListItem }) => {
  const navigate = useNavigate();
  const { source: filtered } = useSearch({ strict: false });
  const { sourceId } = useParams({ strict: false });
  const [disconnectOpen, setDisconnectOpen] = useState(false);
  const leaveIfOnIt = () => {
    if (sourceId === source.id) {
      navigate({ to: "/sources" });
    } else if (filtered === source.id) {
      navigate({ to: "/inbox", search: { view: "needs" } });
    }
  };
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        variant="muted"
        render={
          <Link
            to="/inbox"
            search={{ view: "needs", source: source.id }}
            activeOptions={{ includeSearch: true }}
            activeProps={ACTIVE}
          />
        }
      >
        <span>{source.name}</span>
      </SidebarMenuButton>
      {source.openCount ? (
        <SidebarMenuBadge hideOnHover>
          <WaitingCount>{source.openCount}</WaitingCount>
        </SidebarMenuBadge>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuAction
              showOnHover
              aria-label={`${source.name} options`}
            />
          }
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={() => openConnect(source.name)}>
              <PlugIcon />
              Connect agents
            </DropdownMenuItem>
            <DropdownMenuItem
              render={
                <Link
                  to="/sources/$sourceId"
                  params={{ sourceId: source.id }}
                />
              }
            >
              <SettingsIcon />
              Source settings
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setDisconnectOpen(true)}
          >
            <Trash2Icon />
            Disconnect…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DisconnectDialog
        source={source}
        open={disconnectOpen}
        onOpenChange={setDisconnectOpen}
        onDisconnected={leaveIfOnIt}
      />
    </SidebarMenuItem>
  );
};

const AppSidebar = ({ counts }: { counts: Counts }) => (
  <Sidebar collapsible="none" className="w-full">
    <SidebarHeader>
      <div className="window-bar -ms-2 flex items-center justify-between">
        <Link to="/inbox" search={{ view: "needs" }} className="flex">
          <Wordmark className="text-xl" />
        </Link>
        <SidebarTrigger />
      </div>
    </SidebarHeader>

    <SidebarContent>
      <nav aria-label="Inbox">
        <SidebarGroup>
          <SidebarMenu>
            {VIEWS.map(({ view, label, icon: Icon }) => (
              <SidebarMenuItem key={view}>
                <SidebarMenuButton
                  variant="muted"
                  render={
                    <Link
                      to="/inbox"
                      search={{ view }}
                      activeOptions={{ includeSearch: true }}
                      activeProps={ACTIVE}
                    />
                  }
                >
                  <Icon aria-hidden />
                  <span>{label}</span>
                </SidebarMenuButton>
                {counts?.[view] ? (
                  <SidebarMenuBadge>
                    <ViewCount view={view} count={counts[view]} />
                  </SidebarMenuBadge>
                ) : null}
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </nav>
      <SourcesNav />
    </SidebarContent>

    <SidebarFooter>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            variant="muted"
            render={<Link to="/settings" activeProps={ACTIVE} />}
          >
            <SettingsIcon aria-hidden />
            <span>Settings</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <ShortcutsDialog />
        </SidebarMenuItem>
        <SidebarMenuItem>
          <UserMenu />
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  </Sidebar>
);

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
        if (open !== size > 0) {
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
        minSize="12rem"
        maxSize="24rem"
        className="max-md:hidden"
      >
        {sidebar}
      </ResizablePanel>
      <ResizableHandle
        aria-label="Resize the sidebar"
        className={cn("max-md:hidden", !open && "w-0")}
      />
      <ResizablePanel id="page" className="max-md:flex-1!">
        <SidebarInset className="h-full min-h-0 overflow-hidden">
          {children}
        </SidebarInset>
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
      data-safe-bottom
      defaultOpen={readSidebarOpen()}
      className="h-dvh min-h-0 flex-col"
    >
      <MobileNav counts={counts.data} />
      <Panes sidebar={<AppSidebar counts={counts.data} />}>{children}</Panes>
      <ConnectDialog />
    </SidebarProvider>
  );
};
