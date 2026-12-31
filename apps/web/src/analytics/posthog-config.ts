import type { PostHogConfig } from "posthog-js";

/** What every client of PostHog starts from: it does nothing by itself. */
export const POSTHOG_CONFIG = {
  api_host: "https://eu.i.posthog.com",
  // No flags are used, and this also keeps PostHog from fetching its settings.
  advanced_disable_flags: true,
  disable_external_dependency_loading: true,
  // Counted by countPage: PostHog only tells the first client of a page where it goes next.
  capture_pageview: false,
  autocapture: false,
  rageclick: false,
  disable_session_recording: true,
  disable_surveys: true,
  // The answer is ours to keep (consent.ts): under a name nothing uses, PostHog never finds its own old one.
  consent_persistence_name: "rebots-unused",
  person_profiles: "never",
  // Sent at once: nothing waits that a no would come too late for.
  request_batching: false,
} satisfies Partial<PostHogConfig>;
