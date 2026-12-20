import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@openloops/ui/components/alert-dialog";
import { Button } from "@openloops/ui/components/button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";

import { CopyButton } from "@/components/copy-button";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/utils/trpc";

export const KeyReveal = ({
  value,
  children,
}: {
  value: string;
  children?: ReactNode;
}) => (
  <div className="flex flex-col gap-3">
    <div className="flex flex-wrap items-center gap-2">
      <code className="bg-muted/40 min-w-0 flex-1 rounded-md border px-2 py-1 font-mono text-xs [overflow-wrap:anywhere]">
        {value}
      </code>
      <CopyButton value={value} label="Copy key" />
    </div>
    <p className="text-muted-foreground text-xs/relaxed">
      Store it on the platform as a secret named{" "}
      <code className="text-foreground font-mono">OPENLOOPS_KEY</code>. The
      inbox keeps only a hash, so it can&apos;t show it again.
    </p>
    {children}
  </div>
);

export const KeyPanel = ({
  sourceId,
  sourceName,
  keyPrefix,
  revealedKey,
  onRotated,
}: {
  sourceId: string;
  sourceName: string;
  keyPrefix: string;
  revealedKey: string | null;
  onRotated: (key: string) => void;
}) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const rotate = useMutation(
    trpc.sources.rotateKey.mutationOptions({
      onSuccess: async (result) => {
        onRotated(result.key);
        await queryClient.invalidateQueries({
          queryKey: trpc.sources.get.queryKey({ id: sourceId }),
        });
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );

  if (revealedKey) {
    return <KeyReveal value={revealedKey} />;
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs/relaxed">
      <span className="text-muted-foreground">
        Key <code className="text-foreground font-mono">{keyPrefix}…</code>
      </span>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogTrigger
          render={
            <Button size="sm" variant="outline" disabled={rotate.isPending} />
          }
        >
          Rotate key
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Rotate the key for {sourceName}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The current key stops working at once. Every bot on {sourceName}{" "}
              fails to file items until you give the platform the new key.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep the current key</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setConfirming(false);
                rotate.mutate({ id: sourceId });
              }}
            >
              Rotate key
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
