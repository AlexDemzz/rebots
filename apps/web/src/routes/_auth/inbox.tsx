import { Button } from "@rebots/ui/components/button";
import { Kbd } from "@rebots/ui/components/kbd";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@rebots/ui/components/resizable";
import { useSidebar } from "@rebots/ui/components/sidebar";
import { Skeleton } from "@rebots/ui/components/skeleton";
import { cn } from "@rebots/ui/lib/utils";
import {
  noop,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeftIcon, XIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { z } from "zod";

import { ItemDetail, ItemDetailSkeleton } from "@/components/inbox/item-detail";
import { ItemRow } from "@/components/inbox/item-row";
import type { Triage } from "@/components/inbox/triage";
import type {
  InboxItemDetail,
  InboxListItem,
  InboxView,
} from "@/components/inbox/types";
import { useInboxHotkeys } from "@/components/inbox/use-inbox-hotkeys";
import { useTriage } from "@/components/inbox/use-triage";
import { ShowSidebar } from "@/components/show-sidebar";
import { openConnect } from "@/components/sources/connect-dialog";
import { useModalOpen } from "@/lib/modal-open";
import { paneSize, savePaneSize } from "@/lib/pane-layout";
import { useTRPC } from "@/utils/trpc";
import { trpcErrorCode } from "@/utils/trpc-error";

const searchSchema = z.object({
  view: z
    .enum(["needs", "snoozed", "waiting", "done"])
    .default("needs")
    .catch("needs"),
  source: z.string().optional().catch(undefined),
  item: z.string().optional().catch(undefined),
});

const VIEW_TITLE: Record<InboxView, string> = {
  needs: "Needs you",
  snoozed: "Snoozed",
  waiting: "Waiting on bots",
  done: "Done",
};

const EMPTY_COPY: Record<InboxView, string> = {
  needs: "Nothing needs you. New asks from your bots land here.",
  snoozed: "Nothing snoozed.",
  waiting: "No answers waiting on a bot.",
  done: "Nothing closed yet.",
};

const ListSkeleton = () => (
  <ul aria-hidden>
    {[0, 1, 2, 3].map((row) => (
      <li key={row} className="flex flex-col gap-2 border-b py-3 ps-6 pe-4">
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-2.5 w-1/3" />
      </li>
    ))}
  </ul>
);

const EmptyList = ({
  view,
  noSources,
}: {
  view: InboxView;
  noSources: boolean;
}) => {
  if (noSources && view === "needs") {
    return (
      <div className="flex flex-col items-start gap-3 px-6 py-8 text-sm">
        <p className="text-foreground font-medium">No platform connected</p>
        <p className="text-muted-foreground">
          Connect any platform whose bots can use an MCP server. They then file
          their asks here, one per item.
        </p>
        <Button onClick={() => openConnect()}>Connect a platform</Button>
      </div>
    );
  }
  return (
    <p className="text-muted-foreground px-6 py-8 text-sm">
      {EMPTY_COPY[view]}
    </p>
  );
};

const ItemList = ({
  view,
  source,
  selectedId,
  items,
  noSources,
}: {
  view: InboxView;
  source: string | undefined;
  selectedId: string | undefined;
  items: InboxListItem[];
  noSources: boolean;
}) => {
  if (items.length === 0) {
    return <EmptyList view={view} noSources={noSources} />;
  }
  return (
    <ul>
      {items.map((entry) => (
        <ItemRow
          key={entry.id}
          item={entry}
          selected={entry.id === selectedId}
          render={
            <Link to="/inbox" search={{ view, source, item: entry.id }} />
          }
        />
      ))}
    </ul>
  );
};

const DetailPane = ({
  view,
  source,
  selectedId,
  hasItems,
  detail,
  isMissing,
  triage,
  replyRef,
  snoozeOpen,
  onSnoozeOpenChange,
}: {
  view: InboxView;
  source: string | undefined;
  selectedId: string | undefined;
  hasItems: boolean;
  detail: InboxItemDetail | undefined;
  isMissing: boolean;
  triage: Triage;
  replyRef: React.Ref<HTMLTextAreaElement>;
  snoozeOpen: boolean;
  onSnoozeOpenChange: (open: boolean) => void;
}) => {
  const { open: sidebarOpen } = useSidebar();
  if (!selectedId) {
    return hasItems ? (
      <p className="text-muted-foreground px-6 py-5 text-xs">
        Press <Kbd>J</Kbd> to open the first item.
      </p>
    ) : null;
  }
  let body = <ItemDetailSkeleton />;
  if (detail) {
    body = (
      <ItemDetail
        key={detail.id}
        item={detail}
        triage={triage}
        replyRef={replyRef}
        snoozeOpen={snoozeOpen}
        onSnoozeOpenChange={onSnoozeOpenChange}
      />
    );
  } else if (isMissing) {
    body = (
      <p className="text-muted-foreground px-6 py-5 text-xs">
        This item no longer exists. Its source may have been disconnected.
      </p>
    );
  }
  return (
    <>
      <div
        className={cn(
          "flex min-h-11 items-center gap-1 border-b px-2 lg:hidden",
          !sidebarOpen && "md:window-bar"
        )}
      >
        <ShowSidebar />
        <Button
          size="sm"
          variant="ghost"
          render={<Link to="/inbox" search={{ view, source }} />}
        >
          <ArrowLeftIcon data-icon="inline-start" />
          {VIEW_TITLE[view]}
        </Button>
      </div>
      {body}
    </>
  );
};

/** The list and the item, with a handle between them. Narrow windows show one of the two. */
const InboxPanes = ({
  view,
  selected,
  heading,
  list,
  children,
}: {
  view: InboxView;
  selected: boolean;
  heading?: ReactNode;
  list: ReactNode;
  children: ReactNode;
}) => {
  const { open: sidebarOpen } = useSidebar();
  const listSize = useMemo(() => paneSize("list", "26rem"), []);

  return (
    <ResizablePanelGroup
      onLayoutCommit={([size]) => savePaneSize("list", size)}
    >
      <ResizablePanel
        id="list"
        defaultSize={listSize}
        minSize="18rem"
        render={<section aria-label={VIEW_TITLE[view]} />}
        data-has-selection={selected || undefined}
        className="flex flex-col data-has-selection:hidden max-lg:flex-1! lg:data-has-selection:flex"
      >
        <header
          className={cn(
            "flex min-h-11 flex-none items-center gap-2 border-b px-4",
            !sidebarOpen && "md:window-bar"
          )}
        >
          <ShowSidebar />
          <h1 className="font-heading truncate text-base font-medium">
            {VIEW_TITLE[view]}
          </h1>
          {heading}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {list}
        </div>
      </ResizablePanel>

      <ResizableHandle aria-label="Resize the list" className="max-lg:hidden" />

      <ResizablePanel
        id="item"
        minSize="20rem"
        render={<section aria-label="Item" />}
        data-has-selection={selected || undefined}
        className="hidden overflow-y-auto overscroll-contain data-has-selection:block max-lg:flex-1! lg:block"
      >
        {children}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
};

const InboxPending = () => {
  const { view, item } = Route.useSearch();
  return (
    <InboxPanes view={view} selected={Boolean(item)} list={<ListSkeleton />}>
      {item ? <ItemDetailSkeleton /> : null}
    </InboxPanes>
  );
};

const InboxPage = () => {
  const { view, source, item: selectedId } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const replyRef = useRef<HTMLTextAreaElement>(null);
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const modalOpen = useModalOpen();
  const list = useSuspenseQuery({
    ...trpc.inbox.list.queryOptions({ view, sourceId: source }),
    refetchInterval: 15_000,
  });
  const sources = useQuery(trpc.sources.list.queryOptions());
  const items = list.data;
  const index = items.findIndex((entry) => entry.id === selectedId);
  const selected = index === -1 ? undefined : items[index];

  const detail = useQuery({
    ...trpc.inbox.get.queryOptions({ id: selectedId ?? "" }),
    enabled: Boolean(selectedId),
    retry: (failures, error) =>
      failures < 3 && trpcErrorCode(error) !== "NOT_FOUND",
  });

  const select = (id: string | undefined) => {
    navigate({ search: (prev) => ({ ...prev, item: id }), replace: true });
    if (id) {
      document
        .querySelector(`#row-${CSS.escape(id)}`)
        ?.scrollIntoView({ block: "nearest" });
    }
  };

  const triage = useTriage({
    view,
    sourceId: source,
    items,
    selectedId,
    select,
  });
  const { markSeen } = triage;

  useEffect(() => {
    if (selected) {
      markSeen(selected);
    }
  }, [selected, markSeen]);

  useEffect(() => {
    for (const neighbour of [items[index + 1], items[index - 1]]) {
      if (neighbour) {
        void queryClient
          .query(trpc.inbox.get.queryOptions({ id: neighbour.id }))
          .catch(noop);
      }
    }
  }, [items, index, queryClient, trpc]);

  const step = (offset: number) => {
    const next = items[Math.max(0, Math.min(items.length - 1, index + offset))];
    if (next) {
      select(next.id);
    }
  };

  const current = detail.data?.id === selectedId ? detail.data : undefined;

  useInboxHotkeys({
    current,
    triage,
    step,
    hasSelection: index !== -1,
    close: () => select(undefined),
    replyRef,
    openSnooze: () => setSnoozeOpen(true),
    paused: modalOpen,
  });

  const filtered = sources.data?.find((entry) => entry.id === source);

  return (
    <InboxPanes
      view={view}
      selected={Boolean(selectedId)}
      heading={
        <>
          {filtered ? (
            <span className="text-muted-foreground flex items-center text-xs">
              <Link
                to="/sources/$sourceId"
                params={{ sourceId: filtered.id }}
                className="hover:text-foreground"
              >
                {filtered.name}
              </Link>
              <Button
                size="icon-xs"
                variant="ghost"
                aria-label={`Show all sources, not just ${filtered.name}`}
                render={<Link to="/inbox" search={{ view }} />}
              >
                <XIcon />
              </Button>
            </span>
          ) : null}
          {index === -1 ? null : (
            <span className="text-muted-foreground ms-auto flex-none text-xs tabular-nums">
              {index + 1} / {items.length}
            </span>
          )}
        </>
      }
      list={
        <ItemList
          view={view}
          source={source}
          selectedId={selectedId}
          items={items}
          noSources={sources.data?.length === 0}
        />
      }
    >
      <DetailPane
        view={view}
        source={source}
        selectedId={selectedId}
        hasItems={items.length > 0}
        detail={current}
        isMissing={trpcErrorCode(detail.error) === "NOT_FOUND"}
        triage={triage}
        replyRef={replyRef}
        snoozeOpen={snoozeOpen}
        onSnoozeOpenChange={setSnoozeOpen}
      />
    </InboxPanes>
  );
};

export const Route = createFileRoute("/_auth/inbox")({
  // The list is full of local times, which only the browser can write. The server sends the data.
  ssr: "data-only",
  validateSearch: searchSchema,
  loaderDeps: ({ search: { view, source, item } }) => ({ view, source, item }),
  loader: async ({
    cause,
    context: { queryClient, trpc },
    deps: { view, source, item },
    preload,
  }) => {
    const detail = item
      ? queryClient.query(trpc.inbox.get.queryOptions({ id: item })).catch(noop)
      : undefined;
    const list = trpc.inbox.list.queryOptions({ view, sourceId: source });
    // Hovering refreshes a list that an answer changed. A click settles for the cached one.
    await queryClient.query(preload ? list : { ...list, staleTime: "static" });
    // Within the inbox the selection moves at once, and a skeleton stands in for the item.
    if (cause === "enter") {
      await detail;
    }
  },
  pendingComponent: InboxPending,
  component: InboxPage,
});
