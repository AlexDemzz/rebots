import { enabledSocialProviders } from "@rebots/auth/social";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

import { ENV } from "@/env.server";

/** The providers the sign-in page can offer. None in the desktop app: it opens other sites in the
 * browser, so the session would land there and not in its window. */
export const getSocialProviders = createServerFn({ method: "GET" }).handler(
  () =>
    getRequestHeader("user-agent")?.includes("Electron/")
      ? []
      : enabledSocialProviders(ENV)
);
