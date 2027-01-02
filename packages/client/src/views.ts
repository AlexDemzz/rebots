import { countOf } from "./format";
import type { InboxCounts, InboxView } from "./types";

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

/** What a view says when nothing is in it, on the phone and on the web. */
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
