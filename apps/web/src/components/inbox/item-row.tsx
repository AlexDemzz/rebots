import { cn } from "@rebots/ui/lib/utils";
import { renderElement } from "@ui-sdk/react/primitive";
import type { RenderProp } from "@ui-sdk/react/primitive";

import { SourceTile } from "@/components/sources/source-tile";
import { compactAge, dueLabel, dueUrgency } from "@/lib/format";

import { TONE_CLASS, outcomeLine } from "./outcome";
import type { InboxListItem } from "./types";

export type ItemRowData = Pick<
  InboxListItem,
  | "id"
  | "status"
  | "seenAt"
  | "expiresAt"
  | "title"
  | "bot"
  | "sourceName"
  | "sourceLogo"
  | "kind"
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

const Kind = ({ kind }: { kind: ItemRowData["kind"] }) => {
  if (kind === "approval") {
    return <span className="flex-none">Approval</span>;
  }
  if (kind === "todo") {
    return <span className="flex-none">To-do</span>;
  }
  return null;
};

/** One row of the list. `render` is what opens the item: a link in the app, a button in the landing preview. */
export const ItemRow = ({
  item,
  selected,
  render,
}: {
  item: ItemRowData;
  selected: boolean;
  render: RenderProp;
}) => {
  const open = item.status === "open" || item.status === "snoozed";
  const unread = open && !item.seenAt;
  const outcome = outcomeLine(item);
  const due = open && item.expiresAt ? item.expiresAt : null;

  return (
    <li
      id={`row-${item.id}`}
      data-selected={selected || undefined}
      className="data-selected:bg-brand not-dark:data-selected:on-brand dark:data-selected:bg-foreground/8 dark:data-selected:before:bg-brand [@media(hover:hover)_and_(pointer:fine)]:not-data-selected:hover:bg-accent/60 has-[:focus-visible]:ring-ring/50 forced-colors:data-selected:outline-highlight relative grid grid-cols-[0.625rem_minmax(0,1fr)_auto] gap-x-2.5 border-b py-2.5 ps-3 pe-4 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-inset data-selected:before:absolute data-selected:before:inset-y-0 data-selected:before:start-0 data-selected:before:w-0.75 forced-colors:data-selected:outline-2 forced-colors:data-selected:-outline-offset-2"
    >
      <span
        aria-hidden
        className={cn(
          "mt-1 size-2.5 rounded-full",
          unread
            ? "waiting-marker forced-colors:bg-canvas-text"
            : "bg-transparent"
        )}
      />
      <div className="flex min-w-0 flex-col gap-0.5">
        {renderElement(
          "a",
          {
            "aria-current": selected ? "true" : undefined,
            className: cn(
              "line-clamp-2 text-start text-sm outline-none after:absolute after:inset-0",
              unread ? "text-foreground font-medium" : "text-foreground/80"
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
        <div className="text-muted-foreground flex min-w-0 items-center gap-2 text-xs">
          <SourceTile
            size="xs"
            source={{ name: item.sourceName, logo: item.sourceLogo }}
          />
          <span className="text-foreground/80 truncate">{item.bot}</span>
          <span className="sr-only">via {item.sourceName}</span>
          <Kind kind={item.kind} />
        </div>
        {outcome ? (
          <p className={cn("truncate text-xs", TONE_CLASS[outcome.tone])}>
            {outcome.text}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col items-end gap-0.5 text-xs tabular-nums">
        <time
          dateTime={item.createdAt.toISOString()}
          title={item.createdAt.toLocaleString()}
          className="text-muted-foreground"
        >
          {compactAge(item.createdAt)}
        </time>
        {due ? (
          <span className={DUE_CLASS[dueUrgency(due)]}>{dueLabel(due)}</span>
        ) : null}
      </div>
    </li>
  );
};
