import { connectionSince } from "@rebots/client/connection";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useTRPC } from "@/utils/trpc";

/** Follows a bot that is being connected, to a new source or to one that was there. */
export const useConnection = () => {
  const trpc = useTRPC();
  const { data, isFetchedAfterMount } = useQuery({
    ...trpc.sources.list.queryOptions(),
    refetchInterval: 3000,
    refetchOnMount: "always",
  });
  const sources = isFetchedAfterMount ? data : undefined;
  const [before, setBefore] = useState<typeof sources>();
  if (sources && !before) {
    setBefore(sources);
  }
  return connectionSince(before ?? [], before && sources ? sources : []);
};
