import { createServerFn } from "@tanstack/react-start";

import { ENV } from "@/env.server";
import { isOwnComputer } from "@/lib/own-computer";
import { requestOrigin } from "@/lib/request-origin";

/**
 * The public token of this server's PostHog project, or null when it counts nothing. A server at
 * work on the site never counts, whatever key it was given: its visits went to the real project.
 */
export const getPostHogKey = createServerFn({ method: "GET" }).handler(() =>
  import.meta.env.DEV || isOwnComputer(requestOrigin())
    ? null
    : ENV.POSTHOG_KEY || null
);
