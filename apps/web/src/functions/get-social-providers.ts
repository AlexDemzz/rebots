import { enabledSocialProviders } from "@rebots/auth/social";
import { createServerFn } from "@tanstack/react-start";

import { ENV } from "@/env.server";
import { isDesktopRequest } from "@/lib/desktop-request";

/** The providers the sign-in page can offer. */
export const getSocialProviders = createServerFn({ method: "GET" }).handler(
  () => (isDesktopRequest() ? [] : enabledSocialProviders(ENV))
);
