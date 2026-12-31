import { connectionSince } from "@rebots/client/connection";
import { useIsMutating, useQuery } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";
import { useEffect, useState } from "react";

import { countConnections } from "@/analytics/connections";
import { useTRPC } from "@/lib/trpc";

/** Follows a bot that is being connected, from the moment the screen opens. */
export const useConnection = () => {
  const trpc = useTRPC();
  const isFocused = useIsFocused();
  // A webhook is saved paused, then tested: until the test ends, that is not news.
  const isTesting =
    useIsMutating({ mutationKey: trpc.sources.updateReply.mutationKey() }) > 0;
  const { data, isFetchedAfterMount } = useQuery({
    ...trpc.sources.list.queryOptions(),
    refetchInterval: isFocused && !isTesting ? 3000 : false,
    refetchOnMount: "always",
    refetchOnWindowFocus: !isTesting,
  });
  // The copy kept on the phone can be days old.
  const sources = isFetchedAfterMount ? data : undefined;
  const [before, setBefore] = useState<typeof sources>();
  if (sources && !before) {
    setBefore(sources);
  }
  useEffect(() => {
    if (before && sources) {
      countConnections(before, sources);
    }
  }, [before, sources]);
  return connectionSince(before ?? [], before && sources ? sources : []);
};
