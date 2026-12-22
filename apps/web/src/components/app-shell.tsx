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
import { useHotkey } from "@tanstack/react-hotkeys";
import { useQuery } from "@tanstack/react-query";
import {
  Link,
  useNavigate,
  useParams,
  useSearch,
} from "@tanstack/react-router";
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
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { authClient } from "@/lib/auth-client";
import { useModalOpen } from "@/lib/modal-open";
import { useTRPC } from "@/utils/trpc";

import { Wordmark } from "./brand/wordmark";
import type { InboxView, SourceListItem } from "./inbox/types";
import { NavItem } from "./nav-item";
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
      <DropdownMenuTrigger
        render={
          <NavItem render={(props) => <button type="button" {...props} />} />
        }
      >
        <span className="truncate">
          {session?.user.name || session?.user.email || "Account"}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" className="w-56">
        <AccountMenuItems />
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const MobileNav = ({ counts }: { counts: Counts }) => (
  <header data-safe-top className="border-b md:hidden">
    <div data-window-bar className="flex min-h-11 items-center gap-2 pe-4">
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
    <nav aria-label="Sources" className="flex flex-col gap-0.5">
      <div className="flex min-h-6 items-center justify-between ps-2">
        <Link
          to="/sources"
          className="text-muted-foreground hover:text-foreground text-xs"
        >
          Sources
        </Link>
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label="Connect a platform"
          onClick={() => openConnect()}
        >
          <PlusIcon />
        </Button>
      </div>
      {sources.data?.map((source) => (
        <SourceNavItem key={source.id} source={source} />
      ))}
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
    <div className="group/source relative">
      <NavItem
        className="group-has-[button:is(:focus,[data-open])]/source:pe-8 [@media(hover:hover)_and_(pointer:fine)]:group-hover/source:pe-8 [@media(hover:none)]:pe-8 [@media(pointer:coarse)]:pe-8"
        render={
          <Link
            to="/inbox"
            search={{ view: "needs", source: source.id }}
            activeOptions={{ includeSearch: true }}
          />
        }
      >
        <span className="flex-1 truncate">{source.name}</span>
        {source.openCount ? (
          <WaitingCount className="group-has-[button:is(:focus,[data-open])]/source:hidden [@media(hover:hover)_and_(pointer:fine)]:group-hover/source:hidden">
            {source.openCount}
          </WaitingCount>
        ) : null}
      </NavItem>
      <div className="absolute inset-y-0 end-1 flex items-center opacity-0 focus-within:opacity-100 has-data-open:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/source:opacity-100 [@media(hover:none)]:opacity-100 [@media(pointer:coarse)]:opacity-100">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                size="icon-xs"
                variant="ghost"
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
      </div>
      <DisconnectDialog
        source={source}
        open={disconnectOpen}
        onOpenChange={setDisconnectOpen}
        onDisconnected={leaveIfOnIt}
      />
    </div>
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
    <div
      data-safe-bottom
      className="grid h-dvh grid-cols-1 grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[13rem_minmax(0,1fr)] md:grid-rows-1 xl:grid-cols-[15rem_minmax(0,1fr)]"
    >
      <aside className="bg-sidebar hidden min-h-0 flex-col border-e md:flex">
        <div data-window-bar className="flex min-h-11 flex-none items-center">
          <Link to="/inbox" search={{ view: "needs" }} className="flex">
            <Wordmark className="text-xl" />
          </Link>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-2 pt-2 pb-3">
          <nav aria-label="Inbox" className="flex flex-col gap-0.5">
            {VIEWS.map(({ view, label, icon: Icon }) => (
              <NavItem
                key={view}
                render={
                  <Link
                    to="/inbox"
                    search={{ view }}
                    activeOptions={{ includeSearch: true }}
                  />
                }
              >
                <Icon aria-hidden />
                <span className="flex-1 truncate">{label}</span>
                <ViewCount view={view} count={counts.data?.[view]} />
              </NavItem>
            ))}
          </nav>

          <SourcesNav />

          <div className="mt-auto flex flex-col gap-0.5">
            <NavItem render={<Link to="/settings" />}>
              <SettingsIcon aria-hidden />
              Settings
            </NavItem>
            <ShortcutsDialog />
            <UserMenu />
          </div>
        </div>
      </aside>

      <MobileNav counts={counts.data} />

      <main className="min-h-0 min-w-0 overflow-hidden">{children}</main>
      <ConnectDialog />
    </div>
  );
};
