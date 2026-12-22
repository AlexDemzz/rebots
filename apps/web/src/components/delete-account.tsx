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
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import { authClient } from "@/lib/auth-client";
import { useTrackModal } from "@/lib/modal-open";
import { toast } from "@/lib/toast";

const STALE_SIGN_IN = "SESSION_EXPIRED";

const signInAgain = async () => {
  await authClient.signOut();
  window.location.assign("/login");
};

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
        toast.error(error.message ?? "Your account wasn't deleted. Try again.");
      }
    },
    onError: () => {
      toast.error("Your account wasn't deleted. Try again.");
    },
  });

  return (
    <section className="flex flex-col gap-3">
      <Heading>
        <HeadingTitle>Delete account</HeadingTitle>
        <HeadingDescription>
          Erases your sources, your items, your answers and your sign-in.
        </HeadingDescription>
      </Heading>
      <Button
        variant="destructive"
        className="self-start"
        onClick={() => {
          setStale(false);
          setOpen(true);
        }}
      >
        Delete account
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {stale ? "Sign in again first" : "Delete your account?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {stale
                ? "You signed in more than a day ago. Sign in again to show it's you, then come back to Settings to delete the account."
                : "Your sources, items and answers go too, and your agents lose access to the inbox. This can't be undone."}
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
