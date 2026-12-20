import { cn } from "@openloops/ui/lib/utils";
import { Link } from "@tanstack/react-router";

import { compactAge, dueLabel, dueUrgency } from "@/lib/format";

import { TONE_CLASS, outcomeLine } from "./outcome";
import type { InboxListItem, InboxView } from "./types";

const DUE_CLASS = {
  overdue: "text-destructive",
  soon: "text-warning",
  later: "text-muted-foreground",
} as const;

const Kind = ({ kind }: { kind: InboxListItem["kind"] }) => {
  if (kind === "approval") {
    return (
      <span className="text-warning flex-none">Approval</span>
    );
  }
  if (kind === "todo") {
    return <span className="flex-none">To-do</span>;
  }
  return null;
};

export const ItemRow = ({
  item,
  view,
  sourceFilter,
  selected,
}: {
  item: InboxListItem;
  view: InboxView;
  sourceFilter: string | undefined;
  selected: boolean;
}) => {
  const open = item.status === "open" || item.status === "snoozed";
  const unread = open && !item.seenAt;
  const outcome = outcomeLine(item);
  const due = open && item.expiresAt ? item.expiresAt : null;

  return (
    <li
      id={`row-${item.id}`}
      data-selected={selected || undefined}
      className="data-selected:bg-accent has-[:focus-visible]:outline-foreground data-selected:before:bg-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent/60 relative grid grid-cols-[0.375rem_minmax(0,1fr)_auto] gap-x-2.5 border-b py-2.5 ps-3 pe-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 data-selected:before:absolute data-selected:before:inset-y-0 data-selected:before:start-0 data-selected:before:w-0.5"
    >
      <span
        aria-hidden
        className={cn(
          "mt-1.5 size-1.5 rounded-full",
          unread ? "bg-foreground" : "bg-transparent"
        )}
      />
      <div className="flex min-w-0 flex-col gap-0.5">
        <Link
          to="/inbox"
          search={{ view, source: sourceFilter, item: item.id }}
          aria-current={selected ? "true" : undefined}
          className={cn(
            "truncate text-xs/relaxed outline-none after:absolute after:inset-0",
            unread ? "text-foreground font-medium" : "text-foreground/80"
          )}
        >
          {unread ? <span className="sr-only">Unread: </span> : null}
          {item.title}
        </Link>
        <div className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
          <span className="text-foreground/70 truncate">{item.bot}</span>
          <span aria-hidden>·</span>
          <span className="truncate">{item.sourceName}</span>
          {item.kind === "approval" || item.kind === "todo" ? (
            <>
              <span aria-hidden>·</span>
              <Kind kind={item.kind} />
            </>
          ) : null}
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
