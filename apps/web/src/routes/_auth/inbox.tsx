import { Button } from "@openloops/ui/components/button";
import { Kbd } from "@openloops/ui/components/kbd";
import { Skeleton } from "@openloops/ui/components/skeleton";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeftIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";

import { ItemDetail, ItemDetailSkeleton } from "@/components/inbox/item-detail";
import { ItemRow } from "@/components/inbox/item-row";
import type {
  InboxItemDetail,
  InboxListItem,
  InboxView,
} from "@/components/inbox/types";
import { useInboxHotkeys } from "@/components/inbox/use-inbox-hotkeys";
import { useTriage } from "@/components/inbox/use-triage";
import type { Triage } from "@/components/inbox/use-triage";
import {
  openConnect,
  useConnectOpen,
} from "@/components/sources/connect-dialog";
import { useTRPC } from "@/utils/trpc";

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

interface UnconnectedSource {
  id: string;
  name: string;
}

const EmptyList = ({
  view,
  noSources,
  unconnected,
}: {
  view: InboxView;
  noSources: boolean;
  unconnected: UnconnectedSource | undefined;
}) => {
  if (noSources && view === "needs") {
    return (
      <div className="flex flex-col items-start gap-3 px-6 py-8 text-xs/relaxed">
        <p className="text-foreground font-medium">No platform connected</p>
        <p className="text-muted-foreground">
          Connect any platform whose bots can use an MCP server. They then file
          their asks here, one per item.
        </p>
        <Button onClick={() => openConnect()}>Connect a platform</Button>
      </div>
    );
  }
  if (unconnected && view === "needs") {
    return (
      <div className="flex flex-col items-start gap-3 px-6 py-8 text-xs/relaxed">
        <p className="text-muted-foreground">
          {unconnected.name} isn&apos;t connected yet.
        </p>
        <Button onClick={() => openConnect(unconnected.id)}>
          Finish setup
        </Button>
      </div>
    );
  }
  return (
    <p className="text-muted-foreground px-6 py-8 text-xs">
      {EMPTY_COPY[view]}
    </p>
  );
};

const ItemList = ({
  view,
  source,
  selectedId,
  items,
  isPending,
  noSources,
  unconnected,
}: {
  view: InboxView;
  source: string | undefined;
  selectedId: string | undefined;
  items: InboxListItem[];
  isPending: boolean;
  noSources: boolean;
  unconnected: UnconnectedSource | undefined;
}) => {
  if (isPending) {
    return <ListSkeleton />;
  }
  if (items.length === 0) {
    return (
      <EmptyList view={view} noSources={noSources} unconnected={unconnected} />
    );
  }
  return (
    <ul>
      {items.map((entry) => (
        <ItemRow
          key={entry.id}
          item={entry}
          view={view}
          sourceFilter={source}
          selected={entry.id === selectedId}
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
  isError,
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
  isError: boolean;
  triage: Triage;
  replyRef: React.Ref<HTMLTextAreaElement>;
  snoozeOpen: boolean;
  onSnoozeOpenChange: (open: boolean) => void;
}) => {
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
  } else if (isError) {
    body = (
      <p className="text-muted-foreground px-6 py-5 text-xs">
        This item no longer exists. Its source may have been disconnected.
      </p>
    );
  }
  return (
    <>
      <div className="border-b px-2 py-1.5 lg:hidden">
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

const InboxPage = () => {
  const { view, source, item: selectedId } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const replyRef = useRef<HTMLTextAreaElement>(null);
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const connectOpen = useConnectOpen();

  const list = useQuery({
    ...trpc.inbox.list.queryOptions({ view, sourceId: source }),
    refetchInterval: 15_000,
  });
  const sources = useQuery(trpc.sources.list.queryOptions());
  const items = useMemo(() => list.data ?? [], [list.data]);
  const index = items.findIndex((entry) => entry.id === selectedId);
  const selected = index === -1 ? undefined : items[index];

  const detail = useQuery({
    ...trpc.inbox.get.queryOptions({ id: selectedId ?? "" }),
    enabled: Boolean(selectedId),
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
        queryClient.prefetchQuery(
          trpc.inbox.get.queryOptions({ id: neighbour.id })
        );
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
    paused: connectOpen,
  });

  const filtered = sources.data?.find((entry) => entry.id === source);
  const sourceName = filtered?.name;

  return (
    <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[minmax(18rem,22rem)_minmax(0,1fr)] xl:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">
      <section
        aria-label={VIEW_TITLE[view]}
        data-has-selection={selectedId ? true : undefined}
        className="flex min-h-0 flex-col border-e data-has-selection:hidden lg:data-has-selection:flex"
      >
        <header className="flex min-h-11 flex-none items-center gap-2 border-b px-4">
          <h1 className="text-sm font-semibold">{VIEW_TITLE[view]}</h1>
          {sourceName ? (
            <Link
              to="/inbox"
              search={{ view }}
              className="text-muted-foreground hover:text-foreground text-xs"
            >
              {sourceName} ×
            </Link>
          ) : null}
          {index === -1 ? null : (
            <span className="text-muted-foreground ms-auto text-xs tabular-nums">
              {index + 1} / {items.length}
            </span>
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <ItemList
            view={view}
            source={source}
            selectedId={selectedId}
            items={items}
            isPending={list.isPending}
            noSources={sources.data?.length === 0}
            unconnected={
              filtered && !filtered.lastSeenAt ? filtered : undefined
            }
          />
        </div>
      </section>

      <section
        aria-label="Item"
        data-has-selection={selectedId ? true : undefined}
        className="hidden min-h-0 overflow-y-auto overscroll-contain data-has-selection:block lg:block"
      >
        <DetailPane
          view={view}
          source={source}
          selectedId={selectedId}
          hasItems={items.length > 0}
          detail={current}
          isError={detail.isError}
          triage={triage}
          replyRef={replyRef}
          snoozeOpen={snoozeOpen}
          onSnoozeOpenChange={setSnoozeOpen}
        />
      </section>
    </div>
  );
};

export const Route = createFileRoute("/_auth/inbox")({
  validateSearch: searchSchema,
  component: InboxPage,
});
