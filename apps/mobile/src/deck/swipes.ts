import { tomorrowMorning, wakeLabel } from "@rebots/client/format";
import { latestSnooze } from "@rebots/client/snooze";
import type { InboxListItem } from "@rebots/client/types";

export interface Swipe {
  /** Said on the card while it is dragged. */
  label: string;
}

export interface SwipeAnswer extends Swipe {
  action: string;
}

export interface SwipeSnooze extends Swipe {
  until: Date;
}

/** What still waits for an answer. An answer that wasn't delivered needs the owner too, but not a swipe. */
export const isAnswerable = (item: Pick<InboxListItem, "status">) =>
  item.status === "open" || item.status === "snoozed";

/** To the right: the answer the bot suggests. Without one a swipe would guess, so it does nothing. */
export const swipeAnswer = (
  item: Pick<InboxListItem, "actions">
): SwipeAnswer | null => {
  const suggested = item.actions.find(({ style }) => style === "primary");
  return suggested ? { action: suggested.id, label: suggested.label } : null;
};

/** To the left: tomorrow morning, or just before the deadline when that comes first. An update is read or replied to, and never put off. */
export const swipeSnooze = (
  item: Pick<InboxListItem, "expiresAt" | "series">,
  now: Date
): SwipeSnooze | null => {
  if (item.series) {
    return null;
  }
  const tomorrow = tomorrowMorning(now);
  const latest = item.expiresAt ? latestSnooze(item.expiresAt, now) : tomorrow;
  if (!latest) {
    return null;
  }
  const until = latest < tomorrow ? latest : tomorrow;
  return { until, label: wakeLabel(until, now) };
};

/** The cards in the order of the list, except that the one in hand never moves under the finger. */
export const orderCards = <Item extends { id: string }>(
  items: Item[],
  currentId: string | null
): Item[] => {
  const current = items.find(({ id }) => id === currentId);
  return current
    ? [current, ...items.filter((item) => item !== current)]
    : items;
};
