import type { InboxListItem } from "@rebots/client/types";
import { useQuery } from "@tanstack/react-query";

import { useTRPC } from "@/lib/trpc";

import { hasLeaving } from "./leaving";
import type { InboxPlace } from "./place";

const NO_ITEMS: InboxListItem[] = [];

/** The list of one place, kept fresh while the app is open. */
export const useInboxList = ({ view, sourceId }: InboxPlace) => {
  const trpc = useTRPC();
  const query = useQuery(
    trpc.inbox.list.queryOptions(
      { view, sourceId },
      // An item whose answer is on its way would come back with the poll.
      { refetchInterval: () => (hasLeaving() ? false : 15_000) }
    )
  );
  return { ...query, items: query.data ?? NO_ITEMS };
};
