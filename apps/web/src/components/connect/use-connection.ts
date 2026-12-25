import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useTRPC } from "@/utils/trpc";

/**
 * Follows a bot that is being connected. Allowing it creates its source at once, so that alone is
 * no proof: it is connected when it has made its first call.
 */
export const useConnection = () => {
  const trpc = useTRPC();
  const { data: sources } = useQuery({
    ...trpc.sources.list.queryOptions(),
    refetchInterval: 3000,
  });
  const [before, setBefore] = useState<ReadonlySet<string>>();
  if (sources && !before) {
    setBefore(new Set(sources.map(({ id }) => id)));
  }
  const added = before && sources?.find(({ id }) => !before.has(id));
  if (!added) {
    return { state: "waiting" as const, source: undefined };
  }
  return added.lastSeenAt
    ? { state: "connected" as const, source: added }
    : { state: "allowed" as const, source: added };
};
