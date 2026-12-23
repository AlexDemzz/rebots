import { expoClient } from "@better-auth/expo/client";
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";

import { API_URL } from "./env";

const scheme = Constants.expoConfig?.scheme;

export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [
    expoClient({
      // The same scheme as in the server's trustedOrigins: it is sent as the origin.
      scheme: typeof scheme === "string" ? scheme : "rebots",
      storagePrefix: "rebots",
      // Cookies and the cached session, in the Keychain or the Keystore, in chunks of 1800 bytes.
      storage: SecureStore,
    }),
    emailOTPClient(),
  ],
});
