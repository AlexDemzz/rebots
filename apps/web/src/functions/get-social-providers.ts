import { enabledSocialProviders } from "@rebots/auth/social";
import { createServerFn } from "@tanstack/react-start";

import { ENV } from "@/env.server";
import { isDesktopRequest } from "@/lib/desktop-request";

/** The providers the sign-in page can offer, and whether it has to send people to their browser for it. */
export const getSocialProviders = createServerFn({ method: "GET" }).handler(
  () => ({
    providers: enabledSocialProviders(ENV),
    isDesktop: isDesktopRequest(),
  })
);
