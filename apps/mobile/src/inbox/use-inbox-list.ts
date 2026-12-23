import type { InboxListItem } from "@rebots/client/types";
import { useQuery } from "@tanstack/react-query";

import { useTRPC } from "@/lib/trpc";

import { hasLeaving } from "./leaving";
import { listInput } from "./place";
import type { InboxPlace } from "./place";

const NO_ITEMS: InboxListItem[] = [];

/** The list of one place, kept fresh while the app is open. */
export const useInboxList = (place: InboxPlace) => {
  const trpc = useTRPC();
  // Only what is used: passing the whole query on would render on every poll, even one that brings
  // nothing new.
  const { data, isPending, isError, refetch } = useQuery(
    trpc.inbox.list.queryOptions(
      listInput(place),
      // An item whose answer is on its way would come back with the poll.
      { refetchInterval: () => (hasLeaving() ? false : 15_000) }
    )
  );
  return { data, items: data ?? NO_ITEMS, isPending, isError, refetch };
};
