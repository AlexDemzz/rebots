import { connectionSince } from "@rebots/client/connection";
import { useIsMutating, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useTRPC } from "@/utils/trpc";

/** Follows a bot that is being connected, to a new source or to one that was there. */
export const useConnection = () => {
  const trpc = useTRPC();
  // A webhook is saved paused, then tested: until the test ends, that is not news.
  const isTesting =
    useIsMutating({ mutationKey: trpc.sources.updateReply.mutationKey() }) > 0;
  const { data, isFetchedAfterMount } = useQuery({
    ...trpc.sources.list.queryOptions(),
    refetchInterval: isTesting ? false : 3000,
    refetchOnMount: "always",
    refetchOnWindowFocus: !isTesting,
  });
  const sources = isFetchedAfterMount ? data : undefined;
  const [before, setBefore] = useState<typeof sources>();
  if (sources && !before) {
    setBefore(sources);
  }
  return connectionSince(before ?? [], before && sources ? sources : []);
};
