import { PAGE_SIZE, cutLine, listInput, nextRows } from "@rebots/client/paging";
import type { InboxListItem, InboxView } from "@rebots/client/types";
import { EMPTY_COPY } from "@rebots/client/views";
import { Button } from "@rebots/ui/components/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@rebots/ui/components/empty";
import { Kbd } from "@rebots/ui/components/kbd";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@rebots/ui/components/resizable";
import { useSidebar } from "@rebots/ui/components/sidebar";
import { Skeleton } from "@rebots/ui/components/skeleton";
import { cn } from "@rebots/ui/lib/utils";
import { IconArrowLeft } from "@tabler/icons-react";
import {
  noop,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { ReactNode, Ref } from "react";
import { z } from "zod";

import { Elsewhere } from "@/components/inbox/elsewhere";
import { EmptyView } from "@/components/inbox/empty-view";
import { ItemBar } from "@/components/inbox/item-bar";
import { ItemDetail, ItemDetailSkeleton } from "@/components/inbox/item-detail";
import { ItemRow } from "@/components/inbox/item-row";
import { useInboxHotkeys } from "@/components/inbox/use-inbox-hotkeys";
import { useTriage } from "@/components/inbox/use-triage";
import { VIEW_LABEL } from "@/components/inbox/views";
import type { RowsHandle } from "@/components/inbox/virtual-rows";
import { VirtualRows } from "@/components/inbox/virtual-rows";
import { MobileMenu } from "@/components/mobile-menu";
import { PaneScroller, PaneTitle } from "@/components/pane";
import { ShowSidebar } from "@/components/show-sidebar";
import { BotNotFound } from "@/components/sources/bot-not-found";
import { NoBots } from "@/components/sources/no-bots";
import { SourceTile } from "@/components/sources/source-tile";
import { useModalOpen } from "@/lib/modal-open";
import { paneSize, savePaneSize } from "@/lib/pane-layout";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/utils/trpc";
import { trpcErrorCode } from "@/utils/trpc-error";

const searchSchema = z
  .object({
    view: z
      .enum(["needs", "snoozed", "waiting", "done"])
      .default("needs")
      .catch("needs"),
    source: z.string().optional().catch(undefined),
    item: z.string().optional().catch(undefined),
  })
  // Only the inbox is shown by source. An old link to the rest of one opens all of it.
  .transform((search) =>
    search.view === "needs" ? search : { ...search, source: undefined }
  );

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

const ItemList = ({
  view,
  source,
  selectedId,
  items,
  more,
  rowsRef,
}: {
  view: InboxView;
  source: string | undefined;
  selectedId: string | undefined;
  items: InboxListItem[];
  more: ReturnType<typeof useLongList>;
  rowsRef: Ref<RowsHandle>;
}) => (
  <>
    {/* Only beside an open item: on its own, an empty list is an EmptyPane. */}
    {items.length === 0 ? (
      <p className="text-muted-foreground px-2.5 py-2 text-sm">
        {EMPTY_COPY[view].title}
      </p>
    ) : null}
    <VirtualRows ref={rowsRef} items={items} selectedId={selectedId}>
      {(entry, place) => (
        <ItemRow
          key={entry.id}
          place={place}
          item={entry}
          selected={entry.id === selectedId}
          render={
            <Link to="/inbox" search={{ view, source, item: entry.id }} />
          }
        />
      )}
    </VirtualRows>
    {more.next > 0 ? (
      <Button
        variant="ghost-muted"
        size="sm"
        className="mt-1"
        aria-disabled={more.isLoading || undefined}
        onClick={more.handleShow}
      >
        Show {more.next} more
      </Button>
    ) : null}
    {more.cut ? (
      <p className="text-muted-foreground px-2.5 py-2 text-xs">{more.cut}</p>
    ) : null}
  </>
);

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
      aria-label={`Back to ${VIEW_LABEL[view]}`}
      render={<Link to="/inbox" search={{ view, source }} />}
    >
      <IconArrowLeft className="rtl:rotate-180" />
    </Button>
  </div>
);

const usePickedSource = (source: string | undefined) => {
  const trpc = useTRPC();
  const sources = useQuery(trpc.sources.list.queryOptions());
  return sources.data?.find((entry) => entry.id === source);
};

/** The name of the list, and the ways out of it. */
const InboxBar = ({
  view,
  source,
}: {
  view: InboxView;
  source: string | undefined;
}) => {
  const { open: sidebarOpen } = useSidebar();
  const picked = usePickedSource(source);
  return (
    <div
      className={cn(
        "window-bar flex h-12 flex-none items-center gap-1 pe-2 [--bar-inset:0.5rem]",
        // The title on the edge of the rows' logos.
        sidebarOpen && "md:ps-4.5"
      )}
    >
      <ShowSidebar />
      <MobileMenu />
      {/* The sidebar leads back to the whole inbox. While it is away, the source's logo does. */}
      {picked ? (
        <Button
          size="icon-sm"
          variant="ghost"
          className={cn("flex-none", sidebarOpen && "md:hidden")}
          aria-label={`Only ${picked.name}. Show the whole inbox`}
          render={<Link to="/inbox" search={{ view }} />}
        >
          <SourceTile source={picked} size="xs" />
        </Button>
      ) : null}
      <PaneTitle>{picked?.name ?? VIEW_LABEL[view]}</PaneTitle>
    </div>
  );
};

/** Without a list there is nothing to open beside it: one pane, its content in the middle of the sheet. */
const EmptyPane = ({
  view,
  source,
  children,
}: {
  view: InboxView;
  source: string | undefined;
  children: ReactNode;
}) => (
  <section
    aria-label={VIEW_LABEL[view]}
    className="flex min-h-0 flex-1 flex-col"
  >
    <InboxBar view={view} source={source} />
    <PaneScroller>
      {/* As much under it as the bar takes above. */}
      <div className="flex min-h-full flex-col pb-12">{children}</div>
    </PaneScroller>
  </section>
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
  const title = usePickedSource(source)?.name ?? VIEW_LABEL[view];

  return (
    <ResizablePanelGroup
      onLayoutCommit={([size]) => savePaneSize("list", size)}
    >
      <ResizablePanel
        id="list"
        defaultSize={listSize}
        minSize="20.5rem"
        render={<section aria-label={title} />}
        data-has-selection={selected || undefined}
        className={cn(
          "flex flex-col data-has-selection:hidden max-lg:flex-1! lg:data-has-selection:flex",
          // Its bar then also holds the sidebar's button, the picked source and, on macOS, the window's buttons.
          !sidebarOpen && "lg:min-w-[calc(23rem+env(titlebar-area-x,0px))]!"
        )}
      >
        <InboxBar view={view} source={source} />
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

/** How much of a list is shown. Another view or source starts again from its first page. */
const useLongList = (view: InboxView, source: string | undefined) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const counts = useQuery(trpc.inbox.counts.queryOptions());
  const [grown, setGrown] = useState({ view, source, limit: PAGE_SIZE });
  const [isLoading, startLoading] = useTransition();
  const isSame = grown.view === view && grown.source === source;
  if (!isSame) {
    setGrown({ view, source, limit: PAGE_SIZE });
  }
  const input = listInput({
    view,
    sourceId: source,
    limit: isSame ? grown.limit : PAGE_SIZE,
  });
  return {
    input,
    next: nextRows(counts.data, input),
    cut: cutLine(counts.data, input),
    isLoading,
    handleShow: () => {
      if (isLoading) {
        return;
      }
      const limit = input.limit + PAGE_SIZE;
      startLoading(async () => {
        try {
          // Fetched first, so the rows on screen stay until the longer list is there.
          await queryClient.query(
            trpc.inbox.list.queryOptions({ ...input, limit })
          );
          setGrown({ view, source, limit });
        } catch {
          toast.error("Couldn’t load more. Try again.");
        }
      });
    },
  };
};

const InboxPage = () => {
  const { view, source, item: selectedId } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const replyRef = useRef<HTMLTextAreaElement>(null);
  const rowsRef = useRef<RowsHandle>(null);
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const modalOpen = useModalOpen();
  const more = useLongList(view, source);
  const list = useSuspenseQuery({
    ...trpc.inbox.list.queryOptions(more.input),
    refetchInterval: 15_000,
  });
  const sources = useQuery(trpc.sources.list.queryOptions());
  const picked = usePickedSource(source);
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
    navigate({
      search: (prev) => ({ ...prev, item: id }),
      replace: true,
      // The router would put the list back where it was, away from the row shown below.
      resetScroll: false,
    });
    if (id) {
      rowsRef.current?.reveal(id);
    }
  };

  const triage = useTriage({
    list: more.input,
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
        <div className="flex min-h-full flex-col">
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                <h2>This item no longer exists</h2>
              </EmptyTitle>
              <EmptyDescription>
                Its bot may have been deleted.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      </ItemPane>
    );
  } else {
    content = (
      <ItemPane itemId={selectedId} bar={<ItemBarSkeleton leading={back} />}>
        <ItemDetailSkeleton />
      </ItemPane>
    );
  }

  const emptyContent = () => {
    if (view === "needs" && sources.data?.length === 0) {
      return <NoBots />;
    }
    if (source && sources.data && !picked) {
      return <BotNotFound as="h2" />;
    }
    return (
      <EmptyView view={view} source={picked}>
        {/* It counts every bot, so it says nothing of the one that is picked. */}
        {view === "needs" && !source ? <Elsewhere /> : null}
      </EmptyView>
    );
  };

  if (items.length === 0 && !selectedId) {
    return (
      <EmptyPane view={view} source={source}>
        {emptyContent()}
      </EmptyPane>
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
          more={more}
          rowsRef={rowsRef}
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
    const list = trpc.inbox.list.queryOptions(
      listInput({ view, sourceId: source })
    );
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
