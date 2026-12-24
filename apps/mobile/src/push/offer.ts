import { useIsFocused, useRouter } from "expo-router";
import Storage from "expo-sqlite/kv-store";
import { useEffect } from "react";

import { useHasQuestions } from "@/analytics/consent";

import { usePushAccess } from "./access";

const OFFERED_KEY = "rebots-notifications-offered";

/**
 * Opens the sheet that offers notifications, once per phone, over the first inbox it shows: after the
 * layout is chosen and the questions of `useAskConsent` are answered. The system asks only once, so
 * its own question waits for a yes there.
 */
export const useOfferNotifications = () => {
  const router = useRouter();
  // Not while the questions are open: their last answer closes them, and would close this instead.
  const isFocused = useIsFocused();
  const access = usePushAccess();
  const hasQuestions = useHasQuestions();
  useEffect(() => {
    if (
      isFocused &&
      !hasQuestions &&
      access === "off" &&
      Storage.getItemSync(OFFERED_KEY) === null
    ) {
      Storage.setItemSync(OFFERED_KEY, "1");
      router.push("/allow-notifications");
    }
  }, [access, hasQuestions, isFocused, router]);
};
