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
import { useEffect, useRef } from "react";
import type { Ref } from "react";

import { SourceTile } from "@/components/sources/source-tile";
import {
  inOneHour,
  nextMonday,
  relativeTime,
  shortTime,
  tomorrowMorning,
  wakeLabel,
} from "@/lib/format";
import { useNow } from "@/lib/use-now";

import { Answers } from "./answers";
import { ItemBlocks } from "./blocks/item-blocks";
import { TONE_CLASS, outcomeLine } from "./outcome";
import { targetOf } from "./triage";
import type { Triage } from "./triage";
import type { ItemDetailData } from "./types";

export const ItemDetailSkeleton = () => (
  <div className="flex max-w-[42rem] flex-col gap-3 px-6 py-5">
    <div className="flex items-center gap-2.5">
      <Skeleton className="size-7" />
      <Skeleton className="h-3.5 w-32" />
    </div>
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
      <DropdownMenuTrigger render={<Button size="sm" variant="ghost-muted" />}>
        Snooze
        <Kbd className="@max-md:hidden">H</Kbd>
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
          variant="secondary"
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
              variant="secondary"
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

/** Who asks, on one line as tall as the buttons beside it. The source is its logo, and its name for whoever can't tell. */
const Sender = ({ item }: { item: ItemDetailData }) => (
  <div className="flex min-w-0 flex-1 basis-28 items-start gap-2.5">
    <SourceTile source={item.source} size="sm" title={item.source.name} />
    <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 py-1 text-sm">
      <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
        {item.bot}
      </span>
      <span className="sr-only">via {item.source.name}</span>
      <time
        dateTime={item.createdAt.toISOString()}
        className="text-muted-foreground flex-none text-xs tabular-nums @max-[21rem]:hidden"
      >
        {shortTime(item.createdAt)}
      </time>
    </p>
  </div>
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
      <div className="flex flex-col gap-2">
        <header className="@container flex flex-col gap-4">
          <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <Sender item={item} />
            {answerable ? (
              <div className="ms-auto -me-3.25 flex items-center">
                <SnoozeMenu
                  item={item}
                  open={snoozeOpen}
                  onOpenChange={onSnoozeOpenChange}
                  onSnooze={(until) => triage.snooze(targetOf(item), until)}
                />
                <Button
                  size="sm"
                  variant="ghost-muted"
                  disabled={triage.busy}
                  onClick={() => triage.dismiss(targetOf(item))}
                >
                  Dismiss
                  <Kbd className="@max-md:hidden">D</Kbd>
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
      </div>

      {item.blocks?.length ? <ItemBlocks blocks={item.blocks} /> : null}

      {answerable ? (
        <Answers
          key={item.id}
          item={item}
          triage={triage}
          replyRef={replyRef}
        />
      ) : (
        <Outcome item={item} triage={triage} />
      )}
    </article>
  );
};
