import { wakeLabel } from "./format";
import type { InboxListItem } from "./types";

export type Tone = "muted" | "warning" | "danger";

type OutcomeSource = Pick<
  InboxListItem,
  | "status"
  | "series"
  | "answer"
  | "deliveryState"
  | "snoozedUntil"
  | "sourceName"
>;

/** An update the owner has cleared. It holds no answer: its bot was told nothing. */
export const isReadUpdate = (
  item: Pick<InboxListItem, "series" | "status" | "answer">
) => item.series !== null && item.status === "resolved" && !item.answer;

const DELIVERY_WORDS: Record<string, { text: string; tone: Tone }> = {
  sending: { text: "sending", tone: "muted" },
  retrying: { text: "retrying", tone: "warning" },
  failed: { text: "not delivered", tone: "danger" },
  not_sent: { text: "not sent, webhook paused", tone: "danger" },
  awaiting_pickup: { text: "waiting for pickup", tone: "muted" },
  delivered: { text: "delivered", tone: "muted" },
  picked_up: { text: "picked up", tone: "muted" },
};

const answerLabel = (item: OutcomeSource) => {
  const label = item.answer?.actionLabel ?? "Reply";
  return item.answer?.by === "default" ? `Default applied: ${label}` : label;
};

export const outcomeLine = (
  item: OutcomeSource
): { text: string; tone: Tone } | null => {
  switch (item.status) {
    case "snoozed": {
      return item.snoozedUntil
        ? { text: `Back ${wakeLabel(item.snoozedUntil)}`, tone: "muted" }
        : null;
    }
    case "answered":
    case "delivered": {
      const delivery = DELIVERY_WORDS[item.deliveryState ?? "sending"] ?? {
        text: "sending",
        tone: "muted" as const,
      };
      return {
        text: `${answerLabel(item)} · ${delivery.text}`,
        tone: delivery.tone,
      };
    }
    case "resolved": {
      if (isReadUpdate(item)) {
        return { text: "Read", tone: "muted" };
      }
      return {
        text: item.answer ? `${answerLabel(item)} · resolved` : "Resolved",
        tone: "muted",
      };
    }
    case "expired": {
      return { text: "Expired with no answer", tone: "muted" };
    }
    case "withdrawn": {
      return { text: "Withdrawn by the bot", tone: "muted" };
    }
    default: {
      return null;
    }
  }
};

export const TONE_CLASS: Record<Tone, string> = {
  muted: "text-muted-foreground",
  warning: "text-warning",
  danger: "text-destructive",
};
