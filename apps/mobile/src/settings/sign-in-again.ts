import { confirm } from "@/components/ui/confirm";

import { signOut } from "./sign-out";

/** Better Auth wants a sign-in from the last day before it changes how an account is opened, or erases it. */
export const askToSignInAgain = (then: string) =>
  confirm({
    title: "Sign in again first",
    message: `You signed in more than a day ago. Sign in again to show it's you, then come back to Settings to ${then}.`,
    cancel: "Cancel",
    action: "Sign in again",
    onConfirm: () => {
      signOut();
    },
  });
