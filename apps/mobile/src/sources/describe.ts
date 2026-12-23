import { countOf, relativeTime, shortTime } from "@rebots/client/format";
import type { SourceDetail, SourceListItem } from "@rebots/client/types";

export type SourceDelivery = SourceDetail["deliveries"][number];

const DAY_MS = 86_400_000;
const STALE_AFTER_DAYS = 3;

export const lastCall = (lastSeenAt: Date, now: number) => {
  const days = Math.floor((now - lastSeenAt.getTime()) / DAY_MS);
  return days >= STALE_AFTER_DAYS
    ? { text: `No call in ${countOf(days, "day", "days")}`, isStale: true }
    : { text: `Last call ${relativeTime(lastSeenAt, now)}`, isStale: false };
};

export const replyMode = (
  source: Pick<SourceListItem, "replyUrl" | "replyDisabledAt">
) => {
  if (!source.replyUrl) {
    return "Bots pull answers";
  }
  return source.replyDisabledAt ? "Webhook paused" : "Webhook";
};

const listOf = (names: string[]) => {
  if (names.length < 3) {
    return names.join(" and ");
  }
  return `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;
};

/** What came from this source, and when it last called. */
export const activity = (source: SourceDetail, now: number) => {
  const filed = `${countOf(source.itemCount, "item", "items")} filed`;
  return {
    filed: source.bots.length
      ? `${filed} by ${listOf(source.bots.map((bot) => bot.name))}`
      : filed,
    call: source.lastSeenAt
      ? `Last call ${relativeTime(source.lastSeenAt, now)}`
      : "No call yet",
  };
};

export const DELIVERY_STATUS: Record<SourceDelivery["status"], string> = {
  delivered: "Delivered",
  pending: "Retrying",
  failed: "Failed",
  abandoned: "Gave up",
  cancelled: "Cancelled",
};

export const hasFailed = (delivery: SourceDelivery) =>
  delivery.status === "failed" || delivery.status === "abandoned";

export const deliveryFacts = (delivery: SourceDelivery) =>
  [
    shortTime(delivery.createdAt),
    countOf(delivery.attempts, "try", "tries"),
    delivery.lastStatusCode ? `HTTP ${delivery.lastStatusCode}` : null,
  ].filter((fact) => fact !== null);

export const deliveryError = (delivery: SourceDelivery) => {
  if (!delivery.lastError || delivery.status === "delivered") {
    return null;
  }
  return delivery.lastError === `HTTP ${delivery.lastStatusCode}`
    ? null
    : delivery.lastError;
};
