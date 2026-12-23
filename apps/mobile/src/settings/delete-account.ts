import { useMutation } from "@tanstack/react-query";
import { Alert } from "react-native";

import { authClient } from "@/lib/auth-client";
import { toast } from "@/lib/toast";

import { askToSignInAgain } from "./sign-in-again";
import { forgetAccount } from "./sign-out";

/** Better Auth only deletes an account within a day of signing in. */
const STALE_SIGN_IN = "SESSION_EXPIRED";
const FAILED = "Your account wasn't deleted. Try again.";

export const useDeleteAccount = () => {
  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await authClient.deleteUser();
      return error;
    },
    onSuccess: async (error) => {
      if (!error) {
        await forgetAccount();
      } else if (error.code === STALE_SIGN_IN) {
        askToSignInAgain("delete the account");
      } else {
        toast.error({ title: error.message ?? FAILED });
      }
    },
    onError: () => {
      toast.error({ title: FAILED });
    },
  });

  return {
    isDeleting: remove.isPending,
    ask: () =>
      Alert.alert(
        "Delete your account?",
        "Your sources, items and answers go too, and your agents lose access to the inbox. This can't be undone.",
        [
          { text: "Keep it", style: "cancel" },
          {
            text: "Delete account",
            style: "destructive",
            onPress: () => remove.mutate(),
          },
        ]
      ),
  };
};
