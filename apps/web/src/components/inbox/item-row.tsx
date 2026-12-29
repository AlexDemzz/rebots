import { compactAge, dueLabel, dueUrgency } from "@rebots/client/format";
import { TONE_CLASS, outcomeLine } from "@rebots/client/outcome";
import type { InboxListItem } from "@rebots/client/types";
import { Separator } from "@rebots/ui/components/separator";
import { cn } from "@rebots/ui/lib/utils";
import { renderElement } from "@ui-sdk/react/primitive";
import type { RenderProp } from "@ui-sdk/react/primitive";

import { SourceTile } from "@/components/sources/source-tile";

import type { RowPlace } from "./virtual-rows";

export type ItemRowData = Pick<
  InboxListItem,
  | "id"
  | "status"
  | "seenAt"
  | "expiresAt"
  | "title"
  | "bot"
  | "series"
  | "sourceName"
  | "sourceLogo"
  | "createdAt"
  | "answer"
  | "deliveryState"
  | "snoozedUntil"
>;

const DUE_CLASS = {
  overdue: "text-destructive",
  soon: "text-warning",
  later: "text-muted-foreground",
} as const;

/** One row of the list. `render` is what opens the item: a link in the app, a button in the landing preview. */
export const ItemRow = ({
  item,
  selected,
  render,
  place,
}: {
  item: ItemRowData;
  selected: boolean;
  render: RenderProp;
  /** In a list that only draws the rows in sight. */
  place?: RowPlace;
}) => {
  const open = item.status === "open" || item.status === "snoozed";
  const unread = open && !item.seenAt;
  const outcome = outcomeLine(item);
  const due = open && item.expiresAt ? item.expiresAt : null;

  return (
    <li
      {...place}
      id={`row-${item.id}`}
      data-selected={selected || undefined}
      className={cn(
        "fine-hover:not-data-selected:bg-muted/50 data-selected:bg-muted has-[:focus-visible]:ring-ring/60 forced-colors:data-selected:outline-highlight relative flex gap-2.5 rounded-2xl px-2.5 py-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-inset forced-colors:data-selected:outline-2 forced-colors:data-selected:-outline-offset-2",
        place && "absolute inset-x-0 top-(--row-top)"
      )}
    >
      {/* Every row has a logo, so every text starts on one edge. What is new is a dot on its corner, which takes no room. */}
      <span className="relative mt-1.25 h-fit flex-none">
        <SourceTile
          size="sm"
          tone={selected ? "ink" : "default"}
          source={{ name: item.sourceName, logo: item.sourceLogo }}
        />
        {unread ? (
          <span
            aria-hidden
            className={cn(
              "forced-colors:bg-canvas-text absolute -end-1 -top-1 size-2.5 rounded-full",
              // Orange waits for an answer, and nothing waits on an update.
              item.series
                ? "bg-muted-foreground ring-page ring-2"
                : "waiting-marker"
            )}
          />
        ) : null}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline gap-3">
          {renderElement(
            "a",
            {
              "aria-current": selected ? "true" : undefined,
              className: cn(
                "line-clamp-2 min-w-0 flex-1 text-start text-sm outline-none after:absolute after:inset-0",
                unread ? "font-medium" : "text-foreground/80",
                selected && "text-foreground"
              ),
              children: (
                <>
                  {unread ? <span className="sr-only">Unread: </span> : null}
                  {item.title}
                </>
              ),
            },
            render
          )}
          <time
            dateTime={item.createdAt.toISOString()}
            title={item.createdAt.toLocaleString()}
            className="text-muted-foreground flex-none text-xs tabular-nums"
          >
            {compactAge(item.createdAt)}
          </time>
        </div>
        <div className="text-muted-foreground flex items-baseline gap-3 text-xs">
          <p className="flex min-w-0 flex-1 gap-2">
            <span className="text-foreground/80 truncate">{item.bot}</span>
            <span className="sr-only">via {item.sourceName}</span>
            {item.series ? <span className="flex-none">Update</span> : null}
          </p>
          {due ? (
            <span
              className={cn(
                "flex-none tabular-nums",
                DUE_CLASS[dueUrgency(due)]
              )}
            >
              {dueLabel(due)}
            </span>
          ) : null}
        </div>
        {outcome ? (
          <p className={cn("truncate text-xs", TONE_CLASS[outcome.tone])}>
            {outcome.text}
          </p>
        ) : null}
      </div>
      {/* On a phone the list is the whole page, and its rows are told apart as in the phone app. */}
      <Separator className="absolute start-12 end-2.5 -bottom-px w-auto! md:hidden [li:last-child>&]:hidden" />
    </li>
  );
};
