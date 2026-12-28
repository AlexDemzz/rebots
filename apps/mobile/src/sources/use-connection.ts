import { connectionSince } from "@rebots/client/connection";
import { useQuery } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";
import { useState } from "react";

import { useTRPC } from "@/lib/trpc";

/** Follows a bot that is being connected, from the moment the screen opens. */
export const useConnection = () => {
  const trpc = useTRPC();
  const isFocused = useIsFocused();
  const { data, isFetchedAfterMount } = useQuery({
    ...trpc.sources.list.queryOptions(),
    refetchInterval: isFocused ? 3000 : false,
    refetchOnMount: "always",
  });
  // The copy kept on the phone can be days old.
  const sources = isFetchedAfterMount ? data : undefined;
  const [before, setBefore] = useState<typeof sources>();
  if (sources && !before) {
    setBefore(sources);
  }
  return connectionSince(before ?? [], before && sources ? sources : []);
};
