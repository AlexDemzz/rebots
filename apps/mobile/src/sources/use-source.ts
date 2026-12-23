import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";

import { useTRPC } from "@/lib/trpc";

/** The source of the current route. */
export const useSource = () => {
  const { sourceId } = useLocalSearchParams<{ sourceId: string }>();
  const trpc = useTRPC();
  return useQuery(trpc.sources.get.queryOptions({ id: sourceId }));
};
