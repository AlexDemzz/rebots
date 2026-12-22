import { createServerFn } from "@tanstack/react-start";

import { ENV } from "@/env.server";

/** The public token of this server's PostHog project, or null when it counts nothing. */
export const getPostHogKey = createServerFn({ method: "GET" }).handler(
  () => ENV.POSTHOG_KEY || null
);
