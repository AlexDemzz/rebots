import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { wakeLabel } from "@/lib/format";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/utils/trpc";

import type { InboxListItem, InboxView } from "./types";

const DOUBLE_TAP_MS = 350;

let lastAdvanceAt = 0;

export const recentlyAdvanced = () =>
  performance.now() - lastAdvanceAt < DOUBLE_TAP_MS;

type Target = Pick<InboxListItem, "id" | "bot" | "sourceName" | "kind">;

const routeLine = (state: string | null, sourceName: string) => {
  switch (state) {
    case "sending": {
      return `Goes to ${sourceName} when the bar runs out.`;
    }
    case "awaiting_pickup": {
      return `${sourceName} picks it up on its next run.`;
    }
    case "not_sent": {
      return `Not sent: answers to ${sourceName} are paused.`;
    }
    default: {
      return null;
    }
  }
};

const fail = (rollback: () => void) => (error: { message: string }) => {
  rollback();
  toast.error(error.message);
};

export const useTriage = (input: {
  view: InboxView;
  sourceId: string | undefined;
  items: InboxListItem[];
  selectedId: string | undefined;
  select: (id: string | undefined) => void;
}) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const listKey = trpc.inbox.list.queryKey({
    view: input.view,
    sourceId: input.sourceId,
  });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: trpc.inbox.pathKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.sources.list.queryKey() }),
    ]);

  const leave = (target: Target) => {
    const index = input.items.findIndex((entry) => entry.id === target.id);
    const previous = queryClient.getQueryData(listKey);
    queryClient.setQueryData(listKey, (rows) =>
      rows?.filter((row) => row.id !== target.id)
    );
    if (input.selectedId === target.id) {
      const next = input.items[index + 1] ?? input.items[index - 1];
      lastAdvanceAt = performance.now();
      input.select(next?.id);
    }
    return () => {
      queryClient.setQueryData(listKey, previous);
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
  const closeMutation = useMutation(trpc.inbox.close.mutationOptions());
  const retryMutation = useMutation(trpc.inbox.retryDelivery.mutationOptions());
  const seenMutation = useMutation(trpc.inbox.markSeen.mutationOptions());

  const answer = (
    target: Target,
    action: string | null,
    text: string | null
  ) => {
    const rollback = leave(target);
    return answerMutation.mutateAsync(
      { id: target.id, action, text },
      {
        onSuccess: async (result) => {
          const label =
            result.item.answer?.actionLabel ?? (text ? "Reply" : "Answer");
          setUndoStack((stack) => [...stack, result.item.id]);
          toast.success(`${label} · ${target.bot}`, {
            description:
              routeLine(result.item.deliveryState, target.sourceName) ??
              undefined,
            duration: Math.max(1000, result.undoUntil.getTime() - Date.now()),
            action: {
              label: "Undo",
              onAction: () => undo.mutate({ id: result.item.id }),
            },
          });
          await refresh();
        },
        onError: fail(rollback),
      }
    );
  };

  return {
    answer,
    dismiss: (target: Target) => answer(target, "dismissed", null),
    markDone: (target: Target) =>
      answer(
        target,
        target.kind === "approval" ? "handled_elsewhere" : "done",
        null
      ),
    snooze: (target: Target, until: Date | null) => {
      const rollback = leave(target);
      return snoozeMutation.mutateAsync(
        { id: target.id, until },
        {
          onSuccess: async (row) => {
            toast.info(
              row.snoozedUntil
                ? `Snoozed until ${wakeLabel(row.snoozedUntil)}`
                : "Back in Needs you"
            );
            await refresh();
          },
          onError: fail(rollback),
        }
      );
    },
    close: (target: Target) => {
      const rollback = leave(target);
      return closeMutation.mutateAsync(
        { id: target.id },
        {
          onSuccess: async () => {
            toast.info(`Closed · ${target.bot}`);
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
              toast.success(result.message);
            } else {
              toast.error(result.message);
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

export type Triage = ReturnType<typeof useTriage>;
