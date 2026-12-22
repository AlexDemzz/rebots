import { Button } from "@rebots/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@rebots/ui/components/dropdown-menu";
import { Kbd } from "@rebots/ui/components/kbd";
import { Skeleton } from "@rebots/ui/components/skeleton";
import { cn } from "@rebots/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { ArrowUpRightIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Ref } from "react";

import {
  countdown,
  dueUrgency,
  inOneHour,
  nextMonday,
  relativeTime,
  shortTime,
  tomorrowMorning,
  wakeLabel,
} from "@/lib/format";

import { ItemBlocks } from "./blocks/item-blocks";
import { TONE_CLASS, outcomeLine } from "./outcome";
import { ReplyForm } from "./reply-form";
import type { Triage } from "./triage";
import { KIND_LABEL } from "./types";
import type { InboxItemDetail } from "./types";

/** What the detail pane reads of an item, so it can be drawn from plain data. */
export type ItemDetailData = Pick<
  InboxItemDetail,
  | "id"
  | "bot"
  | "kind"
  | "title"
  | "body"
  | "blocks"
  | "actions"
  | "allowText"
  | "defaultAction"
  | "expiresAt"
  | "openUrl"
  | "status"
  | "snoozedUntil"
  | "answer"
  | "answeredAt"
  | "deliveryState"
  | "undoUntil"
  | "createdAt"
> & {
  source: Pick<InboxItemDetail["source"], "id" | "name">;
  deliveries: Pick<
    InboxItemDetail["deliveries"][number],
    "id" | "lastError" | "nextAttemptAt"
  >[];
};

const ACTION_VARIANT = {
  primary: "default",
  danger: "destructive",
  default: "outline",
} as const;

const DUE_CLASS = {
  overdue: "text-destructive",
  soon: "text-warning",
  later: "text-muted-foreground",
} as const;

const useNow = (intervalMs: number) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
};

const targetOf = (item: ItemDetailData) => ({
  id: item.id,
  bot: item.bot,
  kind: item.kind,
  sourceName: item.source.name,
});

export const ItemDetailSkeleton = () => (
  <div className="flex max-w-[42rem] flex-col gap-3 px-6 py-5">
    <Skeleton className="h-3 w-40" />
    <Skeleton className="h-5 w-3/4" />
    <Skeleton className="h-3 w-full" />
    <Skeleton className="h-3 w-2/3" />
  </div>
);

const SNOOZE_PRESETS = [
  { label: "In an hour", at: inOneHour },
  { label: "Tomorrow morning", at: tomorrowMorning },
  { label: "Monday morning", at: nextMonday },
] as const;

const SnoozeMenu = ({
  item,
  open,
  onOpenChange,
  onSnooze,
}: {
  item: ItemDetailData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSnooze: (until: Date | null) => void;
}) => {
  const deadline = item.expiresAt;
  const presets = SNOOZE_PRESETS.map((preset) => ({
    label: preset.label,
    at: preset.at(),
  })).filter((preset) => !deadline || preset.at < deadline);
  const menu = useRef<HTMLDivElement>(null);

  // Opened by its key, the menu saw no press on its trigger and takes no focus on its own.
  useEffect(() => {
    if (open && !menu.current?.contains(document.activeElement)) {
      menu.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    }
  }, [open]);

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger render={<Button size="sm" variant="ghost" />}>
        Snooze
        <Kbd>H</Kbd>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        ref={menu}
        align="end"
        className="w-max min-w-60 overscroll-contain"
      >
        <DropdownMenuGroup>
          {presets.map((preset) => (
            <DropdownMenuItem
              key={preset.label}
              onSelect={() => onSnooze(preset.at)}
            >
              <span className="flex-1">{preset.label}</span>
              <span className="text-muted-foreground tabular-nums">
                {wakeLabel(preset.at)}
              </span>
            </DropdownMenuItem>
          ))}
          {deadline ? (
            <DropdownMenuItem onSelect={() => onSnooze(deadline)}>
              <span className="flex-1">Until the deadline</span>
              <span className="text-muted-foreground tabular-nums">
                {wakeLabel(deadline)}
              </span>
            </DropdownMenuItem>
          ) : null}
          {item.status === "snoozed" ? (
            <DropdownMenuItem onSelect={() => onSnooze(null)}>
              Unsnooze now
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const DeadlineLine = ({ item }: { item: ItemDetailData }) => {
  const now = useNow(30_000);
  if (!item.expiresAt) {
    return null;
  }
  const left = item.expiresAt.getTime() - now;
  const fallback = item.actions.find(
    (action) => action.id === item.defaultAction
  );
  const when = left > 0 ? `in ${countdown(left)}` : "now";
  const consequence = fallback
    ? `“${fallback.label}” applies ${when}, at ${shortTime(item.expiresAt)}.`
    : `Expires ${when}, at ${shortTime(item.expiresAt)}. ${item.bot} is told there was no answer.`;
  return (
    <p
      className={cn(
        "text-xs tabular-nums",
        DUE_CLASS[dueUrgency(item.expiresAt, now)]
      )}
    >
      {consequence}
    </p>
  );
};

const ApprovalActions = ({
  item,
  triage,
}: {
  item: ItemDetailData;
  triage: Triage;
}) => (
  <div data-slot="item-approval" className="flex flex-col gap-2">
    <div data-slot="item-actions" className="flex flex-wrap gap-2">
      {item.openUrl ? (
        <Button
          render={
            <a
              href={item.openUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open in ${item.source.name}`}
            />
          }
        >
          Open in {item.source.name}
          <ArrowUpRightIcon data-icon="inline-end" />
          <Kbd>O</Kbd>
        </Button>
      ) : null}
      <Button
        variant="outline"
        disabled={triage.busy}
        onClick={() => triage.markDone(targetOf(item))}
      >
        Done in {item.source.name}
        <Kbd>E</Kbd>
      </Button>
      {item.actions.map((action, index) => (
        <Button
          key={action.id}
          variant="outline"
          disabled={triage.busy}
          onClick={() => triage.answer(targetOf(item), action.id, null)}
        >
          {action.label}
          <Kbd>{index + 1}</Kbd>
        </Button>
      ))}
    </div>
    <p className="text-muted-foreground text-sm">
      An answer here isn’t a signature. Approve in {item.source.name}, then mark
      it done.
    </p>
  </div>
);

const AnswerActions = ({
  item,
  triage,
}: {
  item: ItemDetailData;
  triage: Triage;
}) => {
  const todoWithoutActions = item.kind === "todo" && item.actions.length === 0;
  return (
    <div data-slot="item-actions" className="flex flex-wrap gap-2">
      {todoWithoutActions ? (
        <Button
          disabled={triage.busy}
          onClick={() => triage.markDone(targetOf(item))}
        >
          Done
          <Kbd>E</Kbd>
        </Button>
      ) : null}
      {item.actions.map((action, index) => (
        <Button
          key={action.id}
          variant={ACTION_VARIANT[action.style ?? "default"]}
          disabled={triage.busy}
          onClick={() => triage.answer(targetOf(item), action.id, null)}
        >
          {action.label}
          {action.id === item.defaultAction ? (
            <span className="opacity-60">· default</span>
          ) : null}
          <Kbd>{index + 1}</Kbd>
        </Button>
      ))}
      {item.openUrl ? (
        <Button
          variant="ghost"
          render={
            <a
              href={item.openUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open in ${item.source.name}`}
            />
          }
        >
          Open in {item.source.name}
          <ArrowUpRightIcon data-icon="inline-end" />
          <Kbd>O</Kbd>
        </Button>
      ) : null}
    </div>
  );
};

const DeliveryDetail = ({
  item,
  triage,
}: {
  item: ItemDetailData;
  triage: Triage;
}) => {
  const [latest] = item.deliveries;
  if (item.deliveryState === "failed" && latest) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-destructive">
          {latest.lastError ?? "The webhook refused the answer."}
        </span>
        <Button
          size="sm"
          variant="outline"
          onClick={() => triage.retry(latest.id)}
        >
          Retry now
        </Button>
        <Button
          size="sm"
          variant="ghost"
          render={
            <Link
              to="/sources/$sourceId"
              params={{ sourceId: item.source.id }}
            />
          }
        >
          Check the webhook
        </Button>
      </div>
    );
  }
  if (item.deliveryState === "not_sent") {
    return (
      <p className="text-destructive text-sm">
        Answers to {item.source.name} are paused.{" "}
        <Link
          to="/sources/$sourceId"
          params={{ sourceId: item.source.id }}
          className="underline underline-offset-2"
        >
          Save its webhook again
        </Link>{" "}
        to send it.
      </p>
    );
  }
  if (item.deliveryState === "retrying" && latest?.nextAttemptAt) {
    return (
      <p className="text-warning text-sm">
        {latest.lastError ?? "No answer from the webhook."} Next try{" "}
        {relativeTime(latest.nextAttemptAt)}.
      </p>
    );
  }
  return null;
};

const Outcome = ({
  item,
  triage,
}: {
  item: ItemDetailData;
  triage: Triage;
}) => {
  const now = useNow(1000);
  const line = outcomeLine({ ...item, sourceName: item.source.name });
  const canUndo =
    item.status === "answered" &&
    item.undoUntil !== null &&
    item.undoUntil.getTime() > now;
  const canClose = item.status === "answered" || item.status === "delivered";

  return (
    <section
      aria-label="Outcome"
      className="flex flex-col gap-2 border-t pt-4 text-sm"
    >
      {line ? (
        <p className={TONE_CLASS[line.tone]}>
          <span className="text-foreground font-medium">{line.text}</span>
          {item.answeredAt ? ` · ${shortTime(item.answeredAt)}` : null}
        </p>
      ) : null}
      {item.answer?.text ? (
        <blockquote className="text-muted-foreground border-s-2 ps-3 whitespace-pre-wrap">
          {item.answer.text}
        </blockquote>
      ) : null}
      <DeliveryDetail item={item} triage={triage} />
      {canUndo || canClose ? (
        <div className="flex gap-2">
          {canUndo ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => triage.undo(item.id)}
            >
              Undo
              <Kbd>Z</Kbd>
            </Button>
          ) : null}
          {canClose ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => triage.close(targetOf(item))}
            >
              Close
              <Kbd>E</Kbd>
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
};

const MetaLine = ({ item }: { item: ItemDetailData }) => (
  <p className="text-muted-foreground flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs">
    <span className="text-foreground font-medium">{item.bot}</span>
    <span aria-hidden>·</span>
    <span>{item.source.name}</span>
    <span aria-hidden>·</span>
    {item.kind === "approval" ? (
      <span className="font-semibold">Approval</span>
    ) : (
      <span>{KIND_LABEL[item.kind]}</span>
    )}
    <span aria-hidden>·</span>
    <time dateTime={item.createdAt.toISOString()}>
      {shortTime(item.createdAt)}
    </time>
  </p>
);

export const ItemDetail = ({
  item,
  triage,
  replyRef,
  snoozeOpen,
  onSnoozeOpenChange,
  titleAs: Title = "h1",
  className,
}: {
  className?: string;
  item: ItemDetailData;
  triage: Triage;
  replyRef: Ref<HTMLTextAreaElement>;
  snoozeOpen: boolean;
  onSnoozeOpenChange: (open: boolean) => void;
  /** The heading level of the item's title, for pages that already have their own h1. */
  titleAs?: "h1" | "h3";
}) => {
  const answerable = item.status === "open" || item.status === "snoozed";

  return (
    <article
      aria-labelledby="item-title"
      className={cn("flex max-w-[42rem] flex-col gap-5 px-6 py-5", className)}
    >
      <header className="flex flex-col gap-2">
        <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <MetaLine item={item} />
          {answerable ? (
            <div className="ms-auto -me-3.25 flex items-center gap-1">
              <SnoozeMenu
                item={item}
                open={snoozeOpen}
                onOpenChange={onSnoozeOpenChange}
                onSnooze={(until) => triage.snooze(targetOf(item), until)}
              />
              <Button
                size="sm"
                variant="ghost"
                disabled={triage.busy}
                onClick={() => triage.dismiss(targetOf(item))}
              >
                Dismiss
                <Kbd>D</Kbd>
              </Button>
            </div>
          ) : null}
        </div>
        <Title
          id="item-title"
          className="font-heading text-lg/tight font-medium"
        >
          {item.title}
        </Title>
        {item.status === "snoozed" && item.snoozedUntil ? (
          <p className="text-muted-foreground text-xs">
            Snoozed until {wakeLabel(item.snoozedUntil)}
          </p>
        ) : null}
      </header>

      {item.body ? (
        <p className="text-foreground/90 text-sm/relaxed whitespace-pre-wrap">
          {item.body}
        </p>
      ) : null}

      {item.blocks?.length ? <ItemBlocks blocks={item.blocks} /> : null}

      {answerable ? (
        <section
          aria-label="Your answer"
          data-slot="item-answer"
          className="flex flex-col gap-4"
        >
          <DeadlineLine item={item} />
          {item.kind === "approval" ? (
            <ApprovalActions item={item} triage={triage} />
          ) : (
            <AnswerActions item={item} triage={triage} />
          )}
          {item.allowText ? (
            <ReplyForm
              key={item.id}
              ref={replyRef}
              bot={item.bot}
              disabled={triage.busy}
              onSend={(text) => triage.answer(targetOf(item), null, text)}
            />
          ) : null}
        </section>
      ) : (
        <Outcome item={item} triage={triage} />
      )}
    </article>
  );
};
