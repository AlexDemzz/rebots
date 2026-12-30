import type { InboxView } from "@rebots/client/types";
import {
  IconChecks,
  IconHourglass,
  IconInbox,
  IconMoonZzz,
} from "@tabler/icons-react";

export const VIEW_LABEL: Record<InboxView, string> = {
  needs: "Inbox",
  snoozed: "Snoozed",
  waiting: "Waiting on bots",
  done: "Done",
};

/** The inbox, then where its items go. In the order of the sidebar. */
export const VIEWS = [
  { view: "needs", label: VIEW_LABEL.needs, icon: IconInbox },
  { view: "snoozed", label: VIEW_LABEL.snoozed, icon: IconMoonZzz },
  { view: "waiting", label: VIEW_LABEL.waiting, icon: IconHourglass },
  { view: "done", label: VIEW_LABEL.done, icon: IconChecks },
] as const;

/** What is done only piles up: its total asks nothing of anyone, so it is not shown. */
export const shownCount = (
  counts: Record<InboxView, number> | undefined,
  view: InboxView
) => (view === "done" ? undefined : counts?.[view]);
