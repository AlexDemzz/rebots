import type { ItemAnswer } from "@rebots/db/inbox-types";

import type { PreviewItem } from "./sample-items";

// The inbox's own undo window (packages/api/src/inbox/retry.ts) and the labels it gives its
// reserved actions (packages/api/src/inbox/items.ts).
export const UNDO_WINDOW_MS = 8000;
const BUILT_IN_LABELS: Record<string, string> = {
  dismissed: "Dismissed",
  done: "Done",
};

export interface AnsweredEntry {
  /** The item as it was in the list, with the answer it got. */
  item: PreviewItem;
  /** Where it sat in the list, so an undo puts it back in place. */
  index: number;
  /** The answer leaves at this time. Until then it can be undone. */
  undoUntil: number;
}

export interface PreviewState {
  /** What still needs the owner, in list order. */
  items: PreviewItem[];
  selectedId: string | undefined;
  /** Answers given, oldest first. */
  answered: AnsweredEntry[];
  /** How many asks were put off with a snooze. */
  snoozed: number;
}

/** What each view holds. Closed asks never come back to the preview. */
export const countsOf = (state: PreviewState) => ({
  needs: state.items.length,
  snoozed: state.snoozed,
  waiting: state.answered.length,
  done: 0,
});

export type PreviewEvent =
  | { type: "select"; id: string | undefined; now: number }
  | { type: "step"; offset: number; now: number }
  | {
      type: "answer";
      id: string;
      action: string | null;
      text: string | null;
      now: number;
    }
  | { type: "snooze"; id: string; until: Date | null; now: number }
  | { type: "undo"; id?: string; now: number }
  | { type: "replay"; items: PreviewItem[] };

export const initialState = (items: PreviewItem[]): PreviewState => ({
  items,
  selectedId: items[0]?.id,
  answered: [],
  snoozed: 0,
});

/** The answer an action or a reply gives, or null when the item cannot take it. */
export const answerOf = (
  item: PreviewItem,
  action: string | null,
  text: string | null
): ItemAnswer | null => {
  const reply = text?.trim() || null;
  if (!action) {
    return reply && item.allowText
      ? { action: null, actionLabel: null, text: reply, by: "owner" }
      : null;
  }
  const actionLabel =
    item.actions.find((entry) => entry.id === action)?.label ??
    BUILT_IN_LABELS[action];
  return actionLabel ? { action, actionLabel, text: reply, by: "owner" } : null;
};

/** The last answer that can still be taken back at `now`. */
export const undoable = (state: PreviewState, now: number) => {
  const last = state.answered.at(-1);
  return last && last.undoUntil > now ? last : undefined;
};

const seen = (items: PreviewItem[], id: string | undefined, now: number) =>
  items.map((item) =>
    item.id === id && !item.seenAt ? { ...item, seenAt: new Date(now) } : item
  );

const select = (
  state: PreviewState,
  id: string | undefined,
  now: number
): PreviewState => {
  if (id !== undefined && !state.items.some((item) => item.id === id)) {
    return state;
  }
  return { ...state, selectedId: id, items: seen(state.items, id, now) };
};

/** Takes an item out of the list. If it was the selected one, the next takes its place. */
const leave = (state: PreviewState, index: number, now: number) => {
  const gone = state.items[index];
  const items = state.items.filter((item) => item.id !== gone?.id);
  if (state.selectedId !== gone?.id) {
    return { items, selectedId: state.selectedId };
  }
  const next = state.items[index + 1] ?? state.items[index - 1];
  return { items: seen(items, next?.id, now), selectedId: next?.id };
};

const undo = (
  state: PreviewState,
  id: string | undefined,
  now: number
): PreviewState => {
  const live = state.answered.filter((entry) => entry.undoUntil > now);
  const entry = id ? live.find(({ item }) => item.id === id) : live.at(-1);
  if (!entry) {
    return live.length === state.answered.length
      ? state
      : { ...state, answered: live };
  }
  const items = [...state.items];
  items.splice(Math.min(entry.index, items.length), 0, {
    ...entry.item,
    status: "open",
    answer: null,
    answeredAt: null,
    undoUntil: null,
  });
  return {
    ...state,
    items,
    selectedId: entry.item.id,
    answered: live.filter((other) => other !== entry),
  };
};

export const reduce = (
  state: PreviewState,
  event: PreviewEvent
): PreviewState => {
  switch (event.type) {
    case "select": {
      return select(state, event.id, event.now);
    }
    case "step": {
      const index = state.items.findIndex(
        (item) => item.id === state.selectedId
      );
      const target =
        index === -1
          ? 0
          : Math.max(0, Math.min(state.items.length - 1, index + event.offset));
      return select(state, state.items[target]?.id, event.now);
    }
    case "answer": {
      const index = state.items.findIndex((item) => item.id === event.id);
      const item = state.items[index];
      const answer = item && answerOf(item, event.action, event.text);
      if (!(item && answer)) {
        return state;
      }
      const undoUntil = event.now + UNDO_WINDOW_MS;
      return {
        ...state,
        ...leave(state, index, event.now),
        answered: [
          ...state.answered,
          {
            item: {
              ...item,
              status: "answered",
              answer,
              answeredAt: new Date(event.now),
              undoUntil: new Date(undoUntil),
            },
            index,
            undoUntil,
          },
        ],
      };
    }
    case "snooze": {
      const index = state.items.findIndex((item) => item.id === event.id);
      // A null `until` wakes a snoozed ask, and the preview never lists one.
      if (index === -1 || !event.until) {
        return state;
      }
      return {
        ...state,
        ...leave(state, index, event.now),
        snoozed: state.snoozed + 1,
      };
    }
    case "undo": {
      return undo(state, event.id, event.now);
    }
    case "replay": {
      return initialState(event.items);
    }
    default: {
      return state;
    }
  }
};
