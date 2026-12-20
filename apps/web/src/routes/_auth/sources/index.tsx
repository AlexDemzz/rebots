import { Button } from "@openloops/ui/components/button";
import { Skeleton } from "@openloops/ui/components/skeleton";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";

import type { SourceListItem } from "@/components/inbox/types";
import { openConnect } from "@/components/sources/connect-dialog";
import { countOf } from "@/components/sources/plural";
import { relativeTime } from "@/lib/format";
import { useTRPC } from "@/utils/trpc";

const DAY_MS = 86_400_000;
const STALE_AFTER_DAYS = 3;

const replyText = (source: SourceListItem) => {
  if (!source.replyUrl) {
    return "Bots pull answers";
  }
  return source.replyDisabledAt ? "Webhook paused" : "Webhook";
};

const LastCall = ({ lastSeenAt, now }: { lastSeenAt: Date; now: number }) => {
  const days = Math.floor((now - lastSeenAt.getTime()) / DAY_MS);
  if (days >= STALE_AFTER_DAYS) {
    return (
      <span className="text-warning">
        No call in {countOf(days, "day", "days")}
      </span>
    );
  }
  return <span>Last call {relativeTime(lastSeenAt, now)}</span>;
};

const SourceRow = ({
  source,
  now,
}: {
  source: SourceListItem;
  now: number;
}) => (
  <li className="has-[a:focus-visible]:ring-ring/40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted/50 relative flex items-baseline gap-4 py-3 has-[a:focus-visible]:ring-2">
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 ps-2">
      <Link
        to="/sources/$sourceId"
        params={{ sourceId: source.id }}
        className="truncate text-sm font-medium outline-none after:absolute after:inset-0"
      >
        {source.name}
      </Link>
      {source.lastSeenAt ? (
        <p className="text-muted-foreground flex flex-wrap gap-x-2 text-xs">
          <LastCall lastSeenAt={source.lastSeenAt} now={now} />
          <span aria-hidden>·</span>
          <span
            data-paused={Boolean(source.replyDisabledAt) || undefined}
            className="data-paused:text-destructive"
          >
            {replyText(source)}
          </span>
        </p>
      ) : (
        <p className="text-muted-foreground text-xs">Not connected</p>
      )}
    </div>
    {source.lastSeenAt ? null : (
      <Button
        size="sm"
        variant="outline"
        className="relative z-10 me-2 self-center"
        aria-label={`Finish setup for ${source.name}`}
        onClick={() => openConnect(source.id)}
      >
        Finish setup
      </Button>
    )}
    {source.openCount > 0 ? (
      <span className="pe-2 text-xs tabular-nums">
        {countOf(source.openCount, "item needs you", "items need you")}
      </span>
    ) : null}
  </li>
);

const SourceList = ({
  sources,
  failed,
  now,
}: {
  sources: SourceListItem[] | undefined;
  failed: boolean;
  now: number;
}) => {
  if (!sources && failed) {
    return (
      <p className="text-destructive text-xs/relaxed">
        Sources didn&apos;t load. Reload the page to try again.
      </p>
    );
  }
  if (!sources) {
    return <Skeleton className="h-24" />;
  }
  if (sources.length === 0) {
    return (
      <p className="text-muted-foreground text-xs/relaxed">
        No platform connected yet. Connect one and its bots can start filing
        items.
      </p>
    );
  }
  return (
    <ul className="flex flex-col divide-y border-y">
      {sources.map((source) => (
        <SourceRow key={source.id} source={source} now={now} />
      ))}
    </ul>
  );
};

const SourcesPage = () => {
  const trpc = useTRPC();
  const sources = useQuery(trpc.sources.list.queryOptions());

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-8">
        <header className="flex items-start gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1 className="text-sm font-semibold">Sources</h1>
            <p className="text-muted-foreground text-xs/relaxed">
              Each platform files items with its own key and gets answers back
              its own way.
            </p>
          </div>
          <Button onClick={() => openConnect()}>
            <PlusIcon data-icon="inline-start" />
            Connect a platform
          </Button>
        </header>

        <SourceList
          sources={sources.data}
          failed={sources.isError}
          now={sources.dataUpdatedAt}
        />
      </div>
    </div>
  );
};

export const Route = createFileRoute("/_auth/sources/")({
  component: SourcesPage,
});
