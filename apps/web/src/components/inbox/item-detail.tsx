import { Button } from "@openloops/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@openloops/ui/components/dropdown-menu";
import { Kbd } from "@openloops/ui/components/kbd";
import { Skeleton } from "@openloops/ui/components/skeleton";
import { cn } from "@openloops/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { ArrowUpRightIcon } from "lucide-react";
import { useEffect, useState } from "react";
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
import { KIND_LABEL } from "./types";
import type { InboxItemDetail } from "./types";
import type { Triage } from "./use-triage";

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

const targetOf = (item: InboxItemDetail) => ({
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
  item: InboxItemDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSnooze: (until: Date | null) => void;
}) => {
  const deadline = item.expiresAt;
  const presets = SNOOZE_PRESETS.map((preset) => ({
    label: preset.label,
    at: preset.at(),
  })).filter((preset) => !deadline || preset.at < deadline);

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger render={<Button size="sm" variant="ghost" />}>
        Snooze
        <Kbd>H</Kbd>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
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

const DeadlineLine = ({ item }: { item: InboxItemDetail }) => {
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
  item: InboxItemDetail;
  triage: Triage;
}) => (
  <div className="flex flex-col gap-2">
    <div className="flex flex-wrap gap-2">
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
    <p className="text-muted-foreground text-xs">
      An answer here isn’t a signature. Approve in {item.source.name}, then mark
      it done.
    </p>
  </div>
);

const AnswerActions = ({
  item,
  triage,
}: {
  item: InboxItemDetail;
  triage: Triage;
}) => {
  const todoWithoutActions = item.kind === "todo" && item.actions.length === 0;
  return (
    <div className="flex flex-wrap gap-2">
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
  item: InboxItemDetail;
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
      <p className="text-destructive text-xs">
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
      <p className="text-warning text-xs">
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
  item: InboxItemDetail;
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
      className="flex flex-col gap-2 border-t pt-4 text-xs/relaxed"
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

const MetaLine = ({ item }: { item: InboxItemDetail }) => (
  <p className="text-muted-foreground flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs">
    <span className="text-foreground font-medium">{item.bot}</span>
    <span aria-hidden>·</span>
    <span>{item.source.name}</span>
    <span aria-hidden>·</span>
    {item.kind === "approval" ? (
      <span className="text-warning">Approval</span>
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
}: {
  item: InboxItemDetail;
  triage: Triage;
  replyRef: Ref<HTMLTextAreaElement>;
  snoozeOpen: boolean;
  onSnoozeOpenChange: (open: boolean) => void;
}) => {
  const answerable = item.status === "open" || item.status === "snoozed";

  return (
    <article
      aria-labelledby="item-title"
      className="flex max-w-[42rem] flex-col gap-5 px-6 py-5"
    >
      <header className="flex flex-col gap-2">
        <div className="grid min-h-7 grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <MetaLine item={item} />
          {answerable ? (
            <div className="flex items-center gap-1">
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
        <h1 id="item-title" className="text-base/snug font-semibold">
          {item.title}
        </h1>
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
        <section aria-label="Your answer" className="flex flex-col gap-4">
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
