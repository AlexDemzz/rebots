import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import {
  deviceAuthorizationClient,
  emailOTPClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  plugins: [
    emailOTPClient(),
    oauthProviderClient(),
    deviceAuthorizationClient(),
  ],
});

// After sign-in or consent inside an OAuth flow, Better Auth answers with the
// next URL of that flow instead of a session.
export const oauthRedirect = (data: unknown): string | null =>
  typeof data === "object" &&
  data !== null &&
  "url" in data &&
  typeof data.url === "string"
    ? data.url
    : null;
