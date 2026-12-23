const REBOTS_APP = "https://rebots.app";
const POSTHOG_EU = "https://eu.i.posthog.com";

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? REBOTS_APP;

/**
 * Where this build reports to, or null when it reports nothing and asks nothing: in development,
 * and without a key. A build that talks to another server than rebots.app, such as the one
 * `pnpm store:images` films, never reaches PostHog itself: only a stand-in named by its host.
 */
export const postHogOf = ({
  isDevelopment,
  apiUrl,
  key,
  host = POSTHOG_EU,
}: {
  isDevelopment: boolean;
  apiUrl: string;
  key: string | undefined;
  host: string | undefined;
}) =>
  isDevelopment || !key || (host === POSTHOG_EU && apiUrl !== REBOTS_APP)
    ? null
    : { key, host };

export const POSTHOG = postHogOf({
  isDevelopment: __DEV__,
  apiUrl: API_URL,
  key: process.env.EXPO_PUBLIC_POSTHOG_KEY,
  host: process.env.EXPO_PUBLIC_POSTHOG_HOST,
});
