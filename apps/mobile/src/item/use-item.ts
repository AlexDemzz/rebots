import { listInput } from "@rebots/client/paging";
import type { InboxListItem } from "@rebots/client/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { useInboxPlace } from "@/inbox/place";
import { useTRPC } from "@/lib/trpc";

const NO_ITEMS: InboxListItem[] = [];

/** One item, and where it stands in the list the inbox shows. The list already knows its question. */
export const useItem = (id: string) => {
  const trpc = useTRPC();
  const place = useInboxPlace();
  // The inbox under this screen keeps the list fresh: this only reads it.
  const { data: items = NO_ITEMS } = useQuery(
    trpc.inbox.list.queryOptions(listInput(place))
  );
  const detail = useQuery(trpc.inbox.get.queryOptions({ id }));
  const index = items.findIndex((entry) => entry.id === id);
  const row = items[index];
  return {
    detail,
    /** What is known already: all of it, or what the list shows. */
    known:
      detail.data ??
      (row && {
        ...row,
        body: null,
        source: {
          id: row.sourceId,
          name: row.sourceName,
          logo: row.sourceLogo,
        },
      }),
    // The list hears first that the item was seen.
    seenAt: (row ?? detail.data)?.seenAt,
    next: items[index + 1] ?? items[index - 1],
    previous: items[index - 1],
  };
};

/** Fetches what the owner will most likely open after this item, so it is there at once. */
export const usePrefetchItems = (...ids: (string | undefined)[]) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [first, second] = ids;
  useEffect(() => {
    for (const id of [first, second]) {
      if (id) {
        void queryClient.prefetchQuery(trpc.inbox.get.queryOptions({ id }));
      }
    }
  }, [first, second, queryClient, trpc]);
};
