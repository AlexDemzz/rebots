import { useIsFocused, useRouter } from "expo-router";
import { useEffect, useRef } from "react";

import { refuseTheRest, useHasQuestions } from "./consent";

/**
 * Opens the questions over the first inbox, right after the layout is chosen, and again when the
 * answers are too old. Back on the inbox without an answer, the sheet was closed, which means no.
 */
export const useAskConsent = () => {
  const router = useRouter();
  const isFocused = useIsFocused();
  const hasQuestions = useHasQuestions();
  const isAsked = useRef(false);
  useEffect(() => {
    if (!hasQuestions) {
      isAsked.current = false;
    } else if (isFocused && isAsked.current) {
      refuseTheRest();
    } else if (isFocused) {
      isAsked.current = true;
      router.push("/help-improve");
    }
  }, [isFocused, hasQuestions, router]);
};
