import {
  openLabel,
  relativeTime,
  shortTime,
  wakeLabel,
} from "@rebots/client/format";
import { READ_ANSWERS_MESSAGE } from "@rebots/client/install";
import { TONE_CLASS, isReadUpdate, outcomeLine } from "@rebots/client/outcome";
import { targetOf } from "@rebots/client/triage";
import type { Triage } from "@rebots/client/triage";
import type { ItemDetailData } from "@rebots/client/types";
import { Button } from "@rebots/ui/components/button";
import { Kbd } from "@rebots/ui/components/kbd";
import { Skeleton } from "@rebots/ui/components/skeleton";
import { IconArrowUpRight } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import type { Ref } from "react";

import { useNow } from "@/lib/use-now";

import { Answers } from "./answers";
import { ItemBlocks } from "./blocks/item-blocks";
import { MarkdownText } from "./blocks/markdown-text";

export const ItemDetailSkeleton = () => (
  <div className="flex flex-col gap-3 px-6 pt-3">
    <Skeleton className="h-5 w-3/4" />
    <Skeleton className="h-3 w-full" />
    <Skeleton className="h-3 w-2/3" />
  </div>
);

/** The page the bot gave with its item, by the name of its site. */
const ItemLink = ({ url }: { url: string }) => {
  const label = openLabel(url);
  return (
    <Button
      variant="secondary"
      className="my-1 h-9 max-w-full self-start md:h-8"
      aria-keyshortcuts="O"
      render={
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          title={url}
          aria-label={label}
        />
      }
    >
      <span className="truncate">{label}</span>
      <IconArrowUpRight />
      <Kbd>O</Kbd>
    </Button>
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
  if (item.status !== "answered") {
    return null;
  }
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
        The webhook is paused. {item.source.name} gets it the next time it
        checks Re:bots.{" "}
        <Link
          to="/sources/$sourceId"
          params={{ sourceId: item.source.id }}
          className="underline underline-offset-2"
        >
          Turn it on again
        </Link>
      </p>
    );
  }
  if (item.deliveryState === "awaiting_pickup") {
    return (
      <p className="text-muted-foreground text-sm">
        {item.source.name} gets it the next time it checks Re:bots. To have it
        check now, tell it “{READ_ANSWERS_MESSAGE}”{" "}
        <Link
          to="/sources/$sourceId"
          params={{ sourceId: item.source.id }}
          className="underline underline-offset-2"
        >
          Set up a webhook
        </Link>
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
    (item.status === "answered" || isReadUpdate(item)) &&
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
              className={canUndo ? undefined : "-ms-3"}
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

export const ItemDetail = ({
  item,
  triage,
  replyRef,
  titleAs: Title = "h1",
}: {
  item: ItemDetailData;
  triage: Triage;
  replyRef: Ref<HTMLTextAreaElement>;
  /** The heading level of the item's title, for pages that already have their own h1. */
  titleAs?: "h1" | "h3";
}) => {
  const answerable = item.status === "open" || item.status === "snoozed";

  return (
    <article
      aria-labelledby="item-title"
      className="flex flex-col gap-5 px-6 pt-3 pb-12"
    >
      <div className="flex flex-col gap-2">
        <header className="flex flex-col gap-2">
          <Title
            id="item-title"
            // Takes the focus once the item before it is answered.
            tabIndex={-1}
            className="font-heading text-lg/tight font-medium outline-none"
          >
            {item.title}
          </Title>
          {item.status === "snoozed" && item.snoozedUntil ? (
            <p className="text-muted-foreground text-xs">
              Snoozed until {wakeLabel(item.snoozedUntil)}
            </p>
          ) : null}
        </header>

        {/* Before the text, however long it is: a bot often tells the owner to open it. */}
        {item.openUrl ? <ItemLink url={item.openUrl} /> : null}
        {item.body ? <MarkdownText text={item.body} /> : null}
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
