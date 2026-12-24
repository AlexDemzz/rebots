import { wakeLabel } from "@rebots/client/format";
import { markAdvanced, routeLine, unsentReplies } from "@rebots/client/triage";
import type { TriageTarget } from "@rebots/client/triage";
import type { InboxListItem } from "@rebots/client/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { count } from "@/analytics/usage";
import type { AnswerMethod } from "@/analytics/usage";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/lib/trpc";

import { hasLeaving, startLeaving, stopLeaving } from "./leaving";

/** These take an ask off the list and tell its bot nothing, so they don't count as answers. */
const OFF_THE_LIST = new Set<string | null>(["done", "dismissed"]);

/**
 * What the owner does with an item. It leaves the lists at once, and comes back if the server
 * refuses. `reopen` shows an item again: after an undo, or when its answer did not go through.
 */
export const useTriage = ({
  reopen,
}: { reopen?: (id: string) => void } = {}) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const lists = { queryKey: trpc.inbox.list.pathKey() };
  const countsKey = trpc.inbox.counts.queryKey();

  const refresh = async () => {
    // A list fetched now would still hold an item whose own answer is on its way.
    if (hasLeaving()) {
      return;
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: trpc.inbox.pathKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.sources.list.queryKey() }),
    ]);
  };

  /** Takes the item out of every list, and returns what puts it back where it was. */
  const leave = (id: string) => {
    startLeaving(id);
    void queryClient.cancelQueries(lists);
    const places = queryClient
      .getQueriesData<InboxListItem[]>(lists)
      .flatMap(([queryKey, rows]) => {
        const index = rows?.findIndex((row) => row.id === id) ?? -1;
        const row = rows?.[index];
        return row ? [{ queryKey, index, row }] : [];
      });
    for (const { queryKey } of places) {
      queryClient.setQueryData<InboxListItem[]>(queryKey, (rows) =>
        rows?.filter((row) => row.id !== id)
      );
    }
    const counts = queryClient.getQueryData(countsKey);
    const row = places[0]?.row;
    if (counts && row?.status === "open") {
      queryClient.setQueryData(countsKey, {
        ...counts,
        needs: Math.max(0, counts.needs - 1),
      });
    }
    return () => {
      for (const { queryKey, index, row: entry } of places) {
        queryClient.setQueryData<InboxListItem[]>(queryKey, (rows) =>
          rows && !rows.some((other) => other.id === id)
            ? [...rows.slice(0, index), entry, ...rows.slice(index)]
            : rows
        );
      }
      if (counts) {
        queryClient.setQueryData(countsKey, counts);
      }
    };
  };

  /** Runs one change of an item that leaves the screen before the server has answered. */
  const settle = async <Result>(
    id: string,
    run: () => Promise<Result>,
    onDone: (result: Result) => void
  ) => {
    const restore = leave(id);
    markAdvanced();
    try {
      const result = await run();
      stopLeaving(id);
      onDone(result);
      await refresh();
      return true;
    } catch (error) {
      stopLeaving(id);
      restore();
      haptics.fail();
      toast.error({
        title: error instanceof Error ? error.message : "That didn't work",
        action: reopen
          ? { label: "Open", onPress: () => reopen(id) }
          : undefined,
        duration: 8000,
      });
      // Refused because the ask changed or was settled meanwhile: show it as it is now.
      await refresh();
      return false;
    }
  };

  // Only their functions: a mutation's result is a new object on each render, and the rows of the
  // list would get new handlers with it.
  const { mutate: sendUndo } = useMutation(
    trpc.inbox.undo.mutationOptions({
      onSuccess: async (row) => {
        await refresh();
        reopen?.(row.id);
      },
      onError: (error) => toast.error({ title: error.message }),
    })
  );
  const { mutateAsync: sendAnswer } = useMutation(
    trpc.inbox.answer.mutationOptions()
  );
  const { mutateAsync: sendSnooze } = useMutation(
    trpc.inbox.snooze.mutationOptions()
  );
  const { mutateAsync: sendClose } = useMutation(
    trpc.inbox.close.mutationOptions()
  );
  const { mutate: sendRetry } = useMutation(
    trpc.inbox.retryDelivery.mutationOptions({
      onSuccess: async (result) => {
        const say = result.ok ? toast.info : toast.error;
        say({ title: result.message });
        await refresh();
      },
      onError: (error) => toast.error({ title: error.message }),
    })
  );
  const { mutate: sendSeen } = useMutation(
    trpc.inbox.markSeen.mutationOptions()
  );

  /** Takes an answer back. What was written with it is in the field again. */
  const undo = (id: string, text: string | null | undefined) => {
    if (text) {
      unsentReplies.set(id, text);
    }
    sendUndo({ id });
  };

  const answer = (
    target: TriageTarget,
    action: string | null,
    text: string | null,
    /** How it was given, which only the screen knows. */
    method?: AnswerMethod
  ) => {
    haptics.commit();
    if (text) {
      // Kept until the server has it: the field that held it is gone by the time it refuses.
      unsentReplies.set(target.id, text);
    }
    return settle(
      target.id,
      () =>
        sendAnswer({
          id: target.id,
          action,
          text,
          version: target.version,
        }),
      ({ item, undoUntil }) => {
        unsentReplies.delete(target.id);
        if (method && !OFF_THE_LIST.has(action)) {
          count("answer_sent", { method });
        }
        // Opened again before it is fetched, it must not ask for an answer it has.
        queryClient.setQueryData(
          trpc.inbox.get.queryKey({ id: target.id }),
          (detail) => detail && { ...detail, ...item, undoUntil }
        );
        const label = item.answer?.actionLabel ?? (text ? "Reply" : "Answer");
        toast.info({
          title: `${label} · ${target.bot}`,
          // One line, as tall as the header it covers: the next question is right under it. Where
          // the answer goes only matters when it goes nowhere.
          description:
            item.deliveryState === "not_sent"
              ? (routeLine(item.deliveryState, target.sourceName) ?? undefined)
              : undefined,
          duration: Math.max(1000, undoUntil.getTime() - Date.now()),
          action: {
            label: "Undo",
            onPress: () => {
              if (Date.now() >= undoUntil.getTime()) {
                toast.error({
                  title: "Too late to undo: the answer has left",
                });
                return;
              }
              undo(target.id, text);
            },
          },
        });
      }
    );
  };

  const snooze = (
    target: Pick<TriageTarget, "id">,
    until: Date | null,
    /** When it was already snoozed: the time an undo goes back to. */
    before: Date | null = null
  ) => {
    haptics.commit();
    return settle(
      target.id,
      () => sendSnooze({ id: target.id, until }),
      (row) => {
        if (!row.snoozedUntil) {
          toast.info({ title: "Back in Needs you" });
          return;
        }
        count("snoozed", {});
        toast.info({
          title: `Snoozed until ${wakeLabel(row.snoozedUntil)}`,
          action: {
            label: "Undo",
            onPress: async () => {
              try {
                await sendSnooze({
                  id: target.id,
                  until: before,
                });
              } catch (error) {
                toast.error({
                  title:
                    error instanceof Error ? error.message : "Unable to undo",
                });
                return;
              }
              // The lists first: a pile of cards can only show what they hold.
              await refresh();
              reopen?.(target.id);
            },
          },
        });
      }
    );
  };

  return {
    answer,
    dismiss: (target: TriageTarget) => answer(target, "dismissed", null),
    markDone: (target: TriageTarget) => answer(target, "done", null),
    snooze,
    close: (target: TriageTarget) =>
      settle(
        target.id,
        () => sendClose({ id: target.id }),
        () => toast.info({ title: `Closed · ${target.bot}` })
      ),
    retry: (deliveryId: string) => sendRetry({ id: deliveryId }),
    undo,
    markSeen: (target: Pick<InboxListItem, "id" | "seenAt">) => {
      if (target.seenAt) {
        return;
      }
      queryClient.setQueriesData<InboxListItem[]>(lists, (rows) =>
        rows?.map((row) =>
          row.id === target.id ? { ...row, seenAt: new Date() } : row
        )
      );
      sendSeen({ id: target.id });
    },
  };
};

export type Triage = ReturnType<typeof useTriage>;
