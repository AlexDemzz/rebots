import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useTRPC } from "@/utils/trpc";

/**
 * Follows a bot that is being connected, to a new source or to one that was there. Neither allowing
 * it nor its first call is proof that it works: platforms call a server just to test it. It is
 * connected when its source got a question since. In a source with other bots, a question from one of
 * them passes for it.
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
  const isConnected =
    source.lastFiledAt && source.lastFiledAt > source.allowedAt;
  return {
    state: isConnected ? ("connected" as const) : ("allowed" as const),
    source,
  };
};
