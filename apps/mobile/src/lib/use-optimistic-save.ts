import { useQueryClient } from "@tanstack/react-query";
import type { MutationKey, QueryKey } from "@tanstack/react-query";
import { useRef } from "react";

import { haptics } from "./haptics";
import { toast } from "./toast";

/**
 * Callbacks for a mutation that saves on its own, as on the web: its values show at once, before
 * the server has them. Saves in one scope run one after the other, and each carries every value, so
 * a refused one changes nothing if another follows. When the last is refused, the values the server
 * last confirmed come back, which are not always those shown before it.
 */
export const useOptimisticSave = <Values>({
  mutationKey,
  scope,
  queryKeys,
  staleKeys = queryKeys,
  read,
  show,
  retry,
}: {
  /** Tells these saves from another mutation that waits in the same scope. */
  mutationKey: MutationKey;
  scope: string;
  /** The queries that `show` writes to. */
  queryKeys: QueryKey[];
  /** What to fetch again once everything is saved, if it is more than that. */
  staleKeys?: QueryKey[];
  read: () => Values | undefined;
  show: (values: Values) => void;
  retry: (values: Values) => void;
}) => {
  const queryClient = useQueryClient();
  const confirmed = useRef<Values>(undefined);
  const refusal = useRef<string>(undefined);

  /** Asked from a callback, when the mutation that calls it still counts. */
  const isOnlySave = () =>
    queryClient.isMutating({
      mutationKey,
      predicate: ({ options }) => options.scope?.id === scope,
    }) === 1;

  return {
    scope: { id: scope },
    onMutate: async (values: Values) => {
      // Its Retry would put an older change back.
      toast.dismiss(refusal.current);
      if (isOnlySave()) {
        confirmed.current = read();
      }
      // A fetch already on its way would bring the old values back.
      await Promise.all(
        queryKeys.map((queryKey) => queryClient.cancelQueries({ queryKey }))
      );
      show(values);
    },
    onSuccess: (_result: unknown, values: Values) => {
      confirmed.current = values;
    },
    onError: (error: { message: string }, values: Values) => {
      if (!isOnlySave()) {
        return;
      }
      if (confirmed.current) {
        show(confirmed.current);
      }
      haptics.fail();
      refusal.current = toast.error({
        title: "Your change wasn't saved",
        description: error.message,
        action: { label: "Retry", onPress: () => retry(values) },
        duration: 8000,
      });
    },
    onSettled: async () => {
      if (isOnlySave()) {
        await Promise.all(
          staleKeys.map((queryKey) =>
            queryClient.invalidateQueries({ queryKey })
          )
        );
      }
    },
  };
};
