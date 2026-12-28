import { countOf, relativeTime } from "@rebots/client/format";
import type { SourceListItem } from "@rebots/client/types";
import { Button } from "@rebots/ui/components/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@rebots/ui/components/item";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { PlusIcon } from "lucide-react";

import { PageHeader, PageTitle } from "@/components/page-header";
import { GUTTERS, PaneScroller } from "@/components/pane";
import { openConnect } from "@/components/sources/connect-dialog";
import { SourceTile } from "@/components/sources/source-tile";
import { useTRPC } from "@/utils/trpc";

const DAY_MS = 86_400_000;
const STALE_AFTER_DAYS = 3;

const replyText = (source: SourceListItem) => {
  if (!source.replyUrl) {
    return "Bots pick up answers";
  }
  return source.replyDisabledAt ? "Instant answers paused" : "Instant answers";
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
  <li>
    <Item
      variant="muted"
      size="sm"
      render={<Link to="/sources/$sourceId" params={{ sourceId: source.id }} />}
    >
      <ItemMedia>
        <SourceTile source={source} />
      </ItemMedia>
      <ItemContent className="basis-32">
        <ItemTitle>{source.name}</ItemTitle>
        {source.lastSeenAt ? (
          <ItemDescription>
            <LastCall lastSeenAt={source.lastSeenAt} now={now} />
            <span aria-hidden> · </span>
            <span
              data-paused={Boolean(source.replyDisabledAt) || undefined}
              className="data-paused:text-destructive"
            >
              {replyText(source)}
            </span>
          </ItemDescription>
        ) : (
          <ItemDescription>Not connected</ItemDescription>
        )}
      </ItemContent>
      {source.openCount > 0 ? (
        <ItemActions>
          <span className="text-xs tabular-nums">
            {countOf(source.openCount, "item needs you", "items need you")}
          </span>
        </ItemActions>
      ) : null}
    </Item>
  </li>
);

const SourceList = ({
  sources,
  now,
}: {
  sources: SourceListItem[];
  now: number;
}) => {
  if (sources.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        No bot connected yet. Connect one and its questions arrive in your
        inbox.
      </p>
    );
  }
  return (
    <ItemGroup>
      {sources.map((source) => (
        <SourceRow key={source.id} source={source} now={now} />
      ))}
    </ItemGroup>
  );
};

const SourcesPage = () => {
  const trpc = useTRPC();
  const sources = useSuspenseQuery(trpc.sources.list.queryOptions());

  return (
    <>
      <PageHeader>
        <PageTitle>Sources</PageTitle>
        <Button size="sm" className="ms-auto" onClick={openConnect}>
          <PlusIcon data-icon="inline-start" />
          Connect a bot
        </Button>
      </PageHeader>
      <PaneScroller className={GUTTERS}>
        <div className="mx-auto flex max-w-2xl flex-col gap-6 px-6 pt-3 pb-12">
          <p className="text-muted-foreground text-sm">
            The bots you connected, and how each one gets your answers.
          </p>

          <SourceList sources={sources.data} now={sources.dataUpdatedAt} />
        </div>
      </PaneScroller>
    </>
  );
};

export const Route = createFileRoute("/_auth/sources/")({
  loader: async ({ context: { queryClient, trpc } }) => {
    await queryClient.query({
      ...trpc.sources.list.queryOptions(),
      staleTime: "static",
    });
  },
  component: SourcesPage,
});
