import type { listInput } from "@rebots/client/paging";
import {
  answeredLine,
  CLOSED_LINE,
  deliveredLine,
  markAdvanced,
  snoozedLine,
  TOO_LATE_LINE,
  unsentReplies,
} from "@rebots/client/triage";
import type { Triage, TriageTarget } from "@rebots/client/triage";
import type { InboxListItem } from "@rebots/client/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { count } from "@/analytics/posthog";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/utils/trpc";

const fail = (rollback: () => void) => (error: { message: string }) => {
  rollback();
  toast.error(error.message);
};

export const useTriage = (input: {
  /** What the list on screen was asked with. */
  list: ReturnType<typeof listInput>;
  items: InboxListItem[];
  selectedId: string | undefined;
  select: (id: string | undefined) => void;
}): Triage => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const listKey = trpc.inbox.list.queryKey(input.list);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: trpc.inbox.pathKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.sources.list.queryKey() }),
    ]);

  const leave = (target: TriageTarget) => {
    const index = input.items.findIndex((entry) => entry.id === target.id);
    const previous = queryClient.getQueryData(listKey);
    queryClient.setQueryData(listKey, (rows) =>
      rows?.filter((row) => row.id !== target.id)
    );
    if (input.selectedId === target.id) {
      const next = input.items[index + 1] ?? input.items[index - 1];
      markAdvanced();
      input.select(next?.id);
    }
    return () => {
      queryClient.setQueryData(listKey, previous);
      markAdvanced();
      input.select(target.id);
    };
  };

  const undo = useMutation(
    trpc.inbox.undo.mutationOptions({
      onSuccess: async (row) => {
        setUndoStack((stack) => stack.filter((id) => id !== row.id));
        await refresh();
        input.select(row.id);
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );

  const answerMutation = useMutation(trpc.inbox.answer.mutationOptions());
  const snoozeMutation = useMutation(trpc.inbox.snooze.mutationOptions());
  const unsnooze = useMutation(
    trpc.inbox.snooze.mutationOptions({
      onSuccess: async (row) => {
        await refresh();
        input.select(row.id);
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );
  const closeMutation = useMutation(trpc.inbox.close.mutationOptions());
  const retryMutation = useMutation(trpc.inbox.retryDelivery.mutationOptions());
  const seenMutation = useMutation(trpc.inbox.markSeen.mutationOptions());

  const answer = (
    target: TriageTarget,
    action: string | null,
    text: string | null
  ) => {
    const rollback = leave(target);
    return answerMutation.mutateAsync(
      { id: target.id, action, text, version: target.version },
      {
        onSuccess: async (result) => {
          unsentReplies.delete(target.id);
          if (action !== "dismissed" && result.item.answer) {
            count("answer_sent", { method: text ? "written" : "button" });
          }
          setUndoStack((stack) => [...stack, result.item.id]);
          // One slot: a new answer replaces the last one's toast, so no queued toast offers
          // an undo whose window has passed.
          toast.success(answeredLine(action, text, result.item.deliveryState), {
            id: "answer",
            duration: Math.max(1000, result.undoUntil.getTime() - Date.now()),
            action: {
              label: "Undo",
              onAction: () => {
                if (Date.now() >= result.undoUntil.getTime()) {
                  toast.error(TOO_LATE_LINE);
                  return;
                }
                undo.mutate({ id: result.item.id });
              },
            },
          });
          await refresh();
        },
        onError: async (error) => {
          if (text) {
            unsentReplies.set(target.id, text);
          }
          fail(rollback)(error);
          // Refused because the ask changed or was settled meanwhile: show it as it is now.
          await refresh();
        },
      }
    );
  };

  return {
    answer,
    dismiss: (target: TriageTarget) => answer(target, "dismissed", null),
    snooze: (target: TriageTarget, until: Date | null) => {
      const before = input.items.find((entry) => entry.id === target.id);
      const rollback = leave(target);
      return snoozeMutation.mutateAsync(
        { id: target.id, until },
        {
          onSuccess: async (row) => {
            if (row.snoozedUntil) {
              toast.success(snoozedLine(row.snoozedUntil), {
                id: "snooze",
                action: {
                  label: "Undo",
                  onAction: () =>
                    unsnooze.mutate({
                      id: target.id,
                      // Snoozed again: back to the time it had.
                      until:
                        before?.status === "snoozed"
                          ? before.snoozedUntil
                          : null,
                    }),
                },
              });
            } else {
              toast.success("Back in your inbox");
            }
            await refresh();
          },
          onError: fail(rollback),
        }
      );
    },
    close: (target: TriageTarget) => {
      const rollback = leave(target);
      return closeMutation.mutateAsync(
        { id: target.id },
        {
          onSuccess: async () => {
            toast.success(CLOSED_LINE);
            await refresh();
          },
          onError: fail(rollback),
        }
      );
    },
    retry: (deliveryId: string) =>
      retryMutation.mutateAsync(
        { id: deliveryId },
        {
          onSuccess: async (result) => {
            if (result.ok) {
              toast.success(deliveredLine(true));
            } else {
              toast.error(deliveredLine(false));
            }
            await refresh();
          },
          onError: (error) => {
            toast.error(error.message);
          },
        }
      ),
    undo: (id: string) => undo.mutate({ id }),
    undoLast: () => {
      const last = undoStack.at(-1);
      if (last) {
        undo.mutate({ id: last });
      }
    },
    markSeen: (target: Pick<InboxListItem, "id" | "seenAt">) => {
      if (target.seenAt) {
        return;
      }
      queryClient.setQueryData(listKey, (rows) =>
        rows?.map((row) =>
          row.id === target.id ? { ...row, seenAt: new Date() } : row
        )
      );
      seenMutation.mutate({ id: target.id });
    },
    busy: answerMutation.isPending,
  };
};
