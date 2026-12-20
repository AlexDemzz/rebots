import { useHotkeys } from "@tanstack/react-hotkeys";
import type { RefObject } from "react";

import type { InboxItemDetail } from "./types";
import { recentlyAdvanced } from "./use-triage";
import type { Triage } from "./use-triage";

const ACTION_KEYS = ["1", "2", "3", "4", "5", "6"] as const;

const guarded = (run: () => unknown) => () => {
  if (!recentlyAdvanced()) {
    run();
  }
};

const isAnswerable = (item: InboxItemDetail | undefined) =>
  item?.status === "open" || item?.status === "snoozed";

const canMarkDone = (item: InboxItemDetail | undefined) => {
  if (!item) {
    return false;
  }
  if (item.status === "answered" || item.status === "delivered") {
    return true;
  }
  const doneKind =
    item.kind === "approval" ||
    (item.kind === "todo" && item.actions.length === 0);
  return isAnswerable(item) && doneKind;
};

const targetOf = (item: InboxItemDetail) => ({
  id: item.id,
  bot: item.bot,
  kind: item.kind,
  sourceName: item.source.name,
});

export const useInboxHotkeys = (input: {
  current: InboxItemDetail | undefined;
  triage: Triage;
  step: (offset: number) => void;
  hasSelection: boolean;
  close: () => void;
  replyRef: RefObject<HTMLTextAreaElement | null>;
  openSnooze: () => void;
  paused: boolean;
}) => {
  const { current, triage } = input;
  const on = !input.paused;
  const answerable = on && isAnswerable(current);
  const first = input.hasSelection ? null : 0;

  useHotkeys([
    {
      hotkey: "J",
      callback: () => input.step(first ?? 1),
      options: { enabled: on },
    },
    {
      hotkey: "ArrowDown",
      callback: () => input.step(first ?? 1),
      options: { enabled: on },
    },
    {
      hotkey: "K",
      callback: () => input.step(first ?? -1),
      options: { enabled: on },
    },
    {
      hotkey: "ArrowUp",
      callback: () => input.step(first ?? -1),
      options: { enabled: on },
    },
    { hotkey: "Escape", callback: input.close, options: { enabled: on } },
    {
      hotkey: "Z",
      callback: () => triage.undoLast(),
      options: { enabled: on },
    },
    {
      hotkey: "R",
      callback: () => input.replyRef.current?.focus(),
      options: { enabled: answerable && Boolean(current?.allowText) },
    },
    {
      hotkey: "H",
      callback: input.openSnooze,
      options: { enabled: answerable },
    },
    {
      hotkey: "D",
      callback: guarded(() => current && triage.dismiss(targetOf(current))),
      options: { enabled: answerable },
    },
    {
      hotkey: "E",
      callback: guarded(() => {
        if (!current) {
          return;
        }
        if (isAnswerable(current)) {
          triage.markDone(targetOf(current));
        } else {
          triage.close(targetOf(current));
        }
      }),
      options: { enabled: on && canMarkDone(current) },
    },
    {
      hotkey: "O",
      callback: () =>
        current?.openUrl &&
        window.open(current.openUrl, "_blank", "noreferrer"),
      options: { enabled: on && Boolean(current?.openUrl) },
    },
    ...ACTION_KEYS.map((key, position) => ({
      hotkey: key,
      callback: guarded(() => {
        const action = current?.actions[position];
        if (current && action) {
          triage.answer(targetOf(current), action.id, null);
        }
      }),
      options: { enabled: answerable && Boolean(current?.actions[position]) },
    })),
  ]);
};
