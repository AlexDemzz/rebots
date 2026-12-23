import type { InboxView } from "@rebots/client/types";

/** The inbox's views, in the order of their tabs. */
export const VIEWS = [
  { view: "needs", label: "Needs you" },
  { view: "snoozed", label: "Snoozed" },
  { view: "waiting", label: "Waiting" },
  { view: "done", label: "Done" },
] as const satisfies { view: InboxView; label: string }[];

export const EMPTY_COPY: Record<InboxView, { title: string; body: string }> = {
  needs: {
    title: "Nothing needs you",
    body: "New asks from your bots land here.",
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
