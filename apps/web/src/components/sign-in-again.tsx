import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@rebots/ui/components/alert-dialog";
import { Button } from "@rebots/ui/components/button";

import { authClient } from "@/lib/auth-client";
import { useTrackModal } from "@/lib/modal-open";

export const signInAgain = async () => {
  await authClient.signOut();
  window.location.assign("/login");
};

/** For what the server only allows within a day of signing in. */
export const SignInAgainDialog = ({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  useTrackModal(open);
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sign in again first</AlertDialogTitle>
          <AlertDialogDescription>
            You signed in more than a day ago. Sign in again to show it&apos;s
            you, then come back to Settings.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Not now</AlertDialogCancel>
          <Button onClick={signInAgain}>Sign in again</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
