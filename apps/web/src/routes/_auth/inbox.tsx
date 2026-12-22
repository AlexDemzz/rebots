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
import { ArrowLeftIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { z } from "zod";

import { ItemBar } from "@/components/inbox/item-bar";
import { ItemDetail, ItemDetailSkeleton } from "@/components/inbox/item-detail";
import { ItemRow } from "@/components/inbox/item-row";
import type { InboxListItem, InboxView } from "@/components/inbox/types";
import { useInboxHotkeys } from "@/components/inbox/use-inbox-hotkeys";
import { useTriage } from "@/components/inbox/use-triage";
import { ViewTabs } from "@/components/inbox/view-tabs";
import { MobileMenu } from "@/components/mobile-menu";
import { PaneScroller } from "@/components/pane";
import { ShowSidebar } from "@/components/show-sidebar";
import { openConnect } from "@/components/sources/connect-dialog";
import { SourceTile } from "@/components/sources/source-tile";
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

const NO_ITEMS: Record<InboxView, number> = {
  needs: 0,
  snoozed: 0,
  waiting: 0,
  done: 0,
};

const EMPTY_COPY: Record<InboxView, string> = {
  needs: "Nothing needs you. New asks from your bots land here.",
  snoozed: "Nothing snoozed.",
  waiting: "No answers waiting on a bot.",
  done: "Nothing closed yet.",
};

const ListSkeleton = () => (
  <ul aria-hidden className="flex flex-col gap-px">
    {[0, 1, 2, 3].map((row) => (
      <li key={row} className="flex items-center gap-2.5 px-2.5 py-2">
        <Skeleton className="size-7 flex-none" />
        <div className="flex h-9.5 flex-1 flex-col justify-center gap-2">
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-2.5 w-1/3" />
        </div>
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
      <div className="flex flex-col items-start gap-3 px-2.5 py-2 text-sm">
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
    <p className="text-muted-foreground px-2.5 py-2 text-sm">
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
    <ul className="flex flex-col gap-px">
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

const Hint = ({ children }: { children: ReactNode }) => (
  <p className="text-muted-foreground grid h-full grid-flow-col place-content-center items-center gap-1 px-6 text-xs">
    {children}
  </p>
);

const ItemBarSkeleton = ({ leading }: { leading: ReactNode }) => (
  <div className="flex h-12 items-center gap-2.5 px-6">
    {leading}
    <Skeleton className="size-7 flex-none" />
    <Skeleton className="h-3.5 w-24" />
  </div>
);

/**
 * The open item under its bar, with its answers docked at the bottom. Both are as wide as the
 * pane: a visible scrollbar lies on the item's padding, and the rule above the answers runs
 * from edge to edge.
 */
const ItemPane = ({
  itemId,
  bar,
  children,
}: {
  itemId: string | undefined;
  bar: ReactNode;
  children: ReactNode;
}) => {
  const { open: sidebarOpen } = useSidebar();
  return (
    <>
      {bar ? (
        <div
          className={cn(
            "window-bar flex-none overflow-hidden [--bar-inset:0px]",
            sidebarOpen ? "md:ps-0" : "lg:ps-0"
          )}
        >
          {bar}
        </div>
      ) : null}
      {/* Keyed, so each item opens at its top. */}
      <PaneScroller
        key={itemId}
        className="docked-actions scroll-pb-0 overflow-x-hidden *:w-[100cqi] has-data-[slot=item-answer]:[--scroll-fade-b-size:0px]"
      >
        {children}
      </PaneScroller>
    </>
  );
};

/** The way back to the list, in a window with room for only one of the two. */
const BackToList = ({
  view,
  source,
}: {
  view: InboxView;
  source: string | undefined;
}) => (
  <div className="-ms-2 flex flex-none items-center lg:hidden">
    <ShowSidebar />
    <Button
      size="icon-sm"
      variant="ghost"
      aria-label={`Back to ${VIEW_TITLE[view]}`}
      render={<Link to="/inbox" search={{ view, source }} />}
    >
      <ArrowLeftIcon className="rtl:rotate-180" />
    </Button>
  </div>
);

/** The list and the item, with a handle between them. Narrow windows show one of the two. */
const InboxPanes = ({
  view,
  source,
  selected,
  list,
  children,
}: {
  view: InboxView;
  source: string | undefined;
  selected: boolean;
  list: ReactNode;
  children: ReactNode;
}) => {
  const { open: sidebarOpen } = useSidebar();
  const listSize = useMemo(() => paneSize("list", "25rem"), []);
  const trpc = useTRPC();
  const counts = useQuery(trpc.inbox.counts.queryOptions());
  const sources = useQuery(trpc.sources.list.queryOptions());
  const filtered = sources.data?.find((entry) => entry.id === source);

  return (
    <ResizablePanelGroup
      onLayoutCommit={([size]) => savePaneSize("list", size)}
    >
      <ResizablePanel
        id="list"
        defaultSize={listSize}
        minSize="20.5rem"
        render={<section aria-label={VIEW_TITLE[view]} />}
        data-has-selection={selected || undefined}
        className={cn(
          "flex flex-col data-has-selection:hidden max-lg:flex-1! lg:data-has-selection:flex",
          // Its bar then also holds the sidebar's button, the picked source and, on macOS, the window's buttons.
          !sidebarOpen && "lg:min-w-[calc(23rem+env(titlebar-area-x,0px))]!"
        )}
      >
        <h1 className="sr-only">{VIEW_TITLE[view]}</h1>
        <div
          className={cn(
            "window-bar flex h-12 flex-none items-center gap-1 pe-2 [--bar-inset:0.5rem]",
            sidebarOpen && "md:ps-2"
          )}
        >
          <ShowSidebar />
          <MobileMenu />
          {/* The sidebar names the source. While it is away the logo does, and leads back to all of them. */}
          {filtered ? (
            <Button
              size="icon-sm"
              variant="ghost"
              className={cn("flex-none", sidebarOpen && "md:hidden")}
              aria-label={`Only ${filtered.name}. Show all inboxes`}
              render={<Link to="/inbox" search={{ view }} />}
            >
              <SourceTile source={filtered} size="xs" />
            </Button>
          ) : null}
          <ViewTabs
            current={view}
            counts={
              source ? (counts.data?.bySource[source] ?? NO_ITEMS) : counts.data
            }
            renderTab={(tab) => (
              <Link to="/inbox" search={{ view: tab, source }} />
            )}
          />
        </div>
        <PaneScroller>
          <div className="px-2 pb-8">{list}</div>
        </PaneScroller>
      </ResizablePanel>

      <ResizableHandle aria-label="Resize the list" className="max-lg:hidden" />

      <ResizablePanel
        id="item"
        minSize="20rem"
        render={<section aria-label="Item" />}
        data-has-selection={selected || undefined}
        className="@container hidden flex-col data-has-selection:flex max-lg:flex-1! lg:flex"
      >
        {children}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
};

/**
 * Keeps the focus with the work. J and K take it along the rows. When what had it is gone,
 * because the item was answered or its pane was hidden, it goes to the question that came
 * instead, or back to the row of the one that was closed.
 */
const useFocusFollows = (
  selectedId: string | undefined,
  shownId: string | undefined
) => {
  const last = useRef(selectedId);
  const alongRows = useRef(false);

  useEffect(() => {
    if (last.current === selectedId) {
      return;
    }
    const row = (id: string | undefined) =>
      id
        ? document.querySelector<HTMLElement>(`#row-${CSS.escape(id)} a`)
        : null;
    if (alongRows.current) {
      row(selectedId)?.focus({ preventScroll: true });
      alongRows.current = false;
      last.current = selectedId;
      return;
    }
    // The question may still be on its way.
    if (selectedId && shownId !== selectedId) {
      return;
    }
    const active = document.activeElement;
    const isLost =
      !active ||
      active === document.body ||
      active.getClientRects().length === 0;
    if (isLost) {
      const target = selectedId
        ? document.querySelector<HTMLElement>("#item-title")
        : row(last.current);
      target?.focus({ preventScroll: true });
    }
    last.current = selectedId;
  }, [selectedId, shownId]);

  return {
    /** Call before a key moves the selection. */
    noteStep: () => {
      alongRows.current = Boolean(
        document.activeElement?.closest("li[id^='row-']")
      );
    },
  };
};

const InboxPending = () => {
  const { view, source, item } = Route.useSearch();
  return (
    <InboxPanes
      view={view}
      source={source}
      selected={Boolean(item)}
      list={<ListSkeleton />}
    >
      {item ? (
        <ItemPane
          itemId={item}
          bar={
            <ItemBarSkeleton
              leading={<BackToList view={view} source={source} />}
            />
          }
        >
          <ItemDetailSkeleton />
        </ItemPane>
      ) : null}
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

  const { noteStep } = useFocusFollows(
    selectedId,
    detail.data?.id === selectedId ? selectedId : undefined
  );

  const step = (offset: number) => {
    const next = items[Math.max(0, Math.min(items.length - 1, index + offset))];
    if (next && next.id !== selectedId) {
      noteStep();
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

  const back = <BackToList view={view} source={source} />;
  const isMissing = trpcErrorCode(detail.error) === "NOT_FOUND";
  let content: ReactNode = null;
  if (!selectedId) {
    content =
      items.length > 0 ? (
        <Hint>
          Press <Kbd>J</Kbd> to open the first item.
        </Hint>
      ) : null;
  } else if (current) {
    content = (
      <ItemPane
        itemId={current.id}
        bar={
          <ItemBar
            item={current}
            triage={triage}
            position={
              index === -1 ? undefined : { index, total: items.length, step }
            }
            snoozeOpen={snoozeOpen}
            onSnoozeOpenChange={setSnoozeOpen}
            leading={back}
          />
        }
      >
        <ItemDetail item={current} triage={triage} replyRef={replyRef} />
      </ItemPane>
    );
  } else if (isMissing) {
    content = (
      <ItemPane
        itemId={selectedId}
        bar={
          <div className="flex h-12 items-center px-6 lg:hidden">{back}</div>
        }
      >
        <Hint>
          This item no longer exists. Its source may have been disconnected.
        </Hint>
      </ItemPane>
    );
  } else {
    content = (
      <ItemPane itemId={selectedId} bar={<ItemBarSkeleton leading={back} />}>
        <ItemDetailSkeleton />
      </ItemPane>
    );
  }

  return (
    <InboxPanes
      view={view}
      source={source}
      selected={Boolean(selectedId)}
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
      {content}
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
