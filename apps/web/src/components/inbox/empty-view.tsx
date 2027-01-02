import type { InboxView, SourceListItem } from "@rebots/client/types";
import { EMPTY_COPY } from "@rebots/client/views";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@rebots/ui/components/empty";

import { LiquidRelease } from "@/components/brand/liquid-release";
import { SourceTile } from "@/components/sources/source-tile";

import { Elsewhere } from "./elsewhere";
import { VIEWS } from "./views";

const ViewMedia = ({
  view,
  source,
}: {
  view: InboxView;
  source: SourceListItem | undefined;
}) => {
  if (source) {
    return (
      <EmptyMedia>
        <SourceTile source={source} size="lg" />
      </EmptyMedia>
    );
  }
  if (view === "needs") {
    return (
      <EmptyMedia>
        {/* As high as the tiles of the other views, so the title stays in place from one to the next. */}
        <LiquidRelease play className="h-10 w-auto" />
      </EmptyMedia>
    );
  }
  const Icon = VIEWS.find((entry) => entry.view === view)?.icon;
  return <EmptyMedia variant="icon">{Icon ? <Icon /> : null}</EmptyMedia>;
};

/** A view with nothing in it, or the part of the inbox of one bot. */
export const EmptyView = ({
  view,
  source,
}: {
  view: InboxView;
  source: SourceListItem | undefined;
}) => {
  const { title, body } = EMPTY_COPY[view];
  return (
    <Empty>
      <EmptyHeader>
        <ViewMedia view={view} source={source} />
        <EmptyTitle>
          <h2>{title}</h2>
        </EmptyTitle>
        <EmptyDescription>{body}</EmptyDescription>
      </EmptyHeader>
      {/* They count every bot, so they say nothing of the one that is picked. */}
      {view === "needs" && !source ? <Elsewhere /> : null}
    </Empty>
  );
};
