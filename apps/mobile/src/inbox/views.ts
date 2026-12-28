import { countOf } from "@rebots/client/format";
import type { InboxCounts, InboxView } from "@rebots/client/types";

/** The inbox, then where its items go. In the order of the menu, as in the web's sidebar. */
export const VIEWS = [
  { view: "needs", label: "Inbox", icon: "inbox", symbol: "tray" },
  { view: "snoozed", label: "Snoozed", icon: "snooze", symbol: "moon.zzz" },
  {
    view: "waiting",
    label: "Waiting on bots",
    icon: "waiting",
    symbol: "hourglass",
  },
  { view: "done", label: "Done", icon: "done", symbol: "checkmark.circle" },
] as const satisfies {
  view: InboxView;
  label: string;
  icon: string;
  symbol: string;
}[];

/** What a view holds, in words. What is done only piles up, so its total is left out. */
export const holds = (counts: InboxCounts | undefined, view: InboxView) => {
  const count = counts?.[view] ?? 0;
  if (count === 0 || view === "done") {
    return;
  }
  return view === "waiting"
    ? countOf(count, "answer", "answers")
    : countOf(count, "ask", "asks");
};

export const EMPTY_COPY: Record<InboxView, { title: string; body: string }> = {
  needs: {
    title: "All clear",
    body: "New asks and updates from your bots land here.",
  },
  snoozed: {
    title: "Nothing snoozed",
    body: "What you put off comes back on its own.",
  },
  waiting: {
    title: "No answers waiting",
    body: "Answers stay here until their bot has acted on them.",
  },
  done: { title: "Nothing closed yet", body: "Settled asks end up here." },
};
