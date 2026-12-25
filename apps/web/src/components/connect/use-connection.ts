import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useTRPC } from "@/utils/trpc";

/**
 * Follows a bot that is being connected, to a new source or to one that was there. Allowing it is
 * no proof that it works: it is connected when its source got a call since. In a source with other
 * bots, a call from one of them passes for it.
 */
export const useConnection = () => {
  const trpc = useTRPC();
  const { data, isFetchedAfterMount } = useQuery({
    ...trpc.sources.list.queryOptions(),
    refetchInterval: 3000,
    refetchOnMount: "always",
  });
  const sources = isFetchedAfterMount ? data : undefined;
  const [before, setBefore] =
    useState<ReadonlyMap<string, number | undefined>>();
  if (sources && !before) {
    setBefore(
      new Map(sources.map(({ id, allowedAt }) => [id, allowedAt?.getTime()]))
    );
  }
  const source =
    before &&
    sources?.find(
      ({ id, allowedAt }) => allowedAt && allowedAt.getTime() !== before.get(id)
    );
  if (!source?.allowedAt) {
    return { state: "waiting" as const, source: undefined };
  }
  const isConnected = source.lastSeenAt && source.lastSeenAt > source.allowedAt;
  return {
    state: isConnected ? ("connected" as const) : ("allowed" as const),
    source,
  };
};
