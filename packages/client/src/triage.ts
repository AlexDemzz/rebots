import { wakeLabel } from "./format";
import type { InboxItemDetail, InboxListItem, ItemDetailData } from "./types";

export type TriageTarget = Pick<InboxListItem, "id" | "bot" | "sourceName"> &
  Pick<InboxItemDetail, "version">;

export const targetOf = (item: ItemDetailData): TriageTarget => ({
  id: item.id,
  bot: item.bot,
  sourceName: item.source.name,
  version: item.version,
});

/** What the inbox does with an item. The app backs it with the server, the landing preview with local state. */
export interface Triage {
  answer: (
    target: TriageTarget,
    action: string | null,
    text: string | null
  ) => Promise<unknown>;
  dismiss: (target: TriageTarget) => Promise<unknown>;
  snooze: (target: TriageTarget, until: Date | null) => Promise<unknown>;
  close: (target: TriageTarget) => Promise<unknown>;
  retry: (deliveryId: string) => Promise<unknown>;
  undo: (id: string) => void;
  undoLast: () => void;
  markSeen: (target: Pick<InboxListItem, "id" | "seenAt">) => void;
  busy: boolean;
}

/** Replies the server refused, by item. The field that held them is gone by the time it says so. */
export const unsentReplies = new Map<string, string>();

const DOUBLE_TAP_MS = 350;

let lastAdvanceAt = 0;

/** Call when answering moves the selection, so a key held a moment too long does not answer the next item. */
export const markAdvanced = () => {
  lastAdvanceAt = performance.now();
};

export const recentlyAdvanced = () =>
  performance.now() - lastAdvanceAt < DOUBLE_TAP_MS;

/** What a notice says once an item is answered: a sentence, without the bot's name. */
export const answeredLine = (
  action: string | null,
  text: string | null,
  deliveryState: string | null
) => {
  if (action === "dismissed") {
    return "Question dismissed";
  }
  if (deliveryState === "not_sent") {
    return "Answer saved, webhook paused";
  }
  return action || text ? "Answer sent" : "Got it";
};

export const snoozedLine = (until: Date) =>
  `Snoozed until ${wakeLabel(until).replace(/^To/u, "to")}`;

export const CLOSED_LINE = "Question closed";

/** Says where an answer goes next, from the delivery state the server gave it. */
export const routeLine = (state: string | null, sourceName: string) => {
  switch (state) {
    case "sending": {
      return `Goes to ${sourceName} in a few seconds.`;
    }
    case "awaiting_pickup": {
      return `${sourceName} picks it up on its next run.`;
    }
    default: {
      return null;
    }
  }
};
