import { countOf } from "@rebots/client/format";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@rebots/ui/components/alert-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useTrackModal } from "@/lib/modal-open";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/utils/trpc";

export const DisconnectDialog = ({
  source,
  open,
  onOpenChange,
  onDisconnected,
}: {
  source: { id: string; name: string; itemCount?: number };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDisconnected: () => void;
}) => {
  useTrackModal(open);
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const remove = useMutation(
    trpc.sources.delete.mutationOptions({
      onSuccess: async () => {
        onOpenChange(false);
        onDisconnected();
        await queryClient.invalidateQueries();
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {source.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {source.itemCount === undefined
              ? "Its items"
              : `Its ${countOf(source.itemCount, "item", "items")}`}{" "}
            and their history go too, and its bots lose access to Re:bots. This
            can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={remove.isPending}
            onClick={() => remove.mutate({ id: source.id })}
          >
            Delete {source.name}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
