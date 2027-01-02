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
import { Button } from "@rebots/ui/components/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemTitle,
} from "@rebots/ui/components/item";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";
import { useTrackModal } from "@/lib/modal-open";
import { toast } from "@/lib/toast";

import { signInAgain } from "./sign-in-again";

const STALE_SIGN_IN = "SESSION_EXPIRED";

export const DeleteAccount = () => {
  const [open, setOpen] = useState(false);
  const [stale, setStale] = useState(false);
  useTrackModal(open);
  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await authClient.deleteUser();
      return error;
    },
    onSuccess: (error) => {
      if (!error) {
        // A full load, so nothing of the account stays in memory.
        window.location.assign("/");
      } else if (error.code === STALE_SIGN_IN) {
        setStale(true);
      } else {
        toast.error(error.message ?? "Your account wasn't deleted");
      }
    },
    onError: () => {
      toast.error("Your account wasn't deleted");
    },
  });

  return (
    <section>
      <Item variant="card" size="sm">
        <ItemContent>
          <ItemTitle>Delete account</ItemTitle>
        </ItemContent>
        <ItemActions>
          <Button
            variant="destructive"
            size="sm"
            aria-label="Delete account"
            onClick={() => {
              setStale(false);
              setOpen(true);
            }}
          >
            Delete
          </Button>
        </ItemActions>
      </Item>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {stale ? "Sign in again first" : "Delete your account?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {stale
                ? "You signed in more than a day ago. Sign in again to show it's you, then come back to Settings to delete the account."
                : "Your bots, questions and answers go too, and no bot can reach the inbox any more. This can't be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            {stale ? (
              <Button onClick={signInAgain}>Sign in again</Button>
            ) : (
              <AlertDialogAction
                variant="destructive"
                disabled={remove.isPending}
                onClick={() => remove.mutate()}
              >
                Delete account
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
