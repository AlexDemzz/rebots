import { PAGE_SIZE, cutLine, listInput, nextRows } from "@rebots/client/paging";
import type { InboxListItem } from "@rebots/client/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useTRPC } from "@/lib/trpc";

import { hasLeaving } from "./leaving";
import { showMore } from "./place";
import type { InboxPlace } from "./place";

const NO_ITEMS: InboxListItem[] = [];

/** The list of one place, kept fresh while the app is open. */
export const useInboxList = (place: InboxPlace) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const input = listInput(place);
  const { data: counts } = useQuery(trpc.inbox.counts.queryOptions());
  // Only what is used: passing the whole query on would render on every poll, even one that brings
  // nothing new.
  const { data, isPending, isError, refetch } = useQuery(
    trpc.inbox.list.queryOptions(
      input,
      // An item whose answer is on its way would come back with the poll.
      { refetchInterval: () => (hasLeaving() ? false : 15_000) }
    )
  );
  // The rows on screen stay until the longer list is there, even when it can't be reached.
  const isGrowing = !data && input.limit > PAGE_SIZE;
  const shown = isGrowing
    ? { ...input, limit: input.limit - PAGE_SIZE }
    : input;
  const rows = isGrowing
    ? queryClient.getQueryData(trpc.inbox.list.queryKey(shown))
    : data;
  return {
    data: rows,
    items: rows ?? NO_ITEMS,
    isPending,
    isError,
    refetch,
    more: {
      /** How many rows "Show more" would add. */
      next: nextRows(counts, shown),
      cut: cutLine(counts, shown),
      isLoading: isGrowing && isPending,
      show: isGrowing
        ? () => {
            void refetch();
          }
        : showMore,
    },
  };
};
