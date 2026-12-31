import { useEffect } from "react";

import { count, useConsent } from "./posthog";

/** When the last sign-up counted here was made, so that opening another page doesn't count it again. */
const KEY = "rebots-signed-up";

/** For the pages a new account can land on. `signedUpAt` is null for any other session. */
export const useCountSignUp = (signedUpAt: number | null) => {
  const { choice } = useConsent();
  useEffect(() => {
    if (choice !== "granted" || signedUpAt === null) {
      return;
    }
    try {
      if (localStorage.getItem(KEY) === String(signedUpAt)) {
        return;
      }
      localStorage.setItem(KEY, String(signedUpAt));
    } catch {
      // Without a trace of it, it would be counted on every page.
      return;
    }
    count("signed_up", {});
  }, [choice, signedUpAt]);
};
