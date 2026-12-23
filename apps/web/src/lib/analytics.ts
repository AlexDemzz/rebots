import type { BeforeSendFn, PostHog, PostHogConfig } from "posthog-js";
import { useSyncExternalStore } from "react";

import { getDesktopBridge } from "./desktop";

const PUBLIC_PAGE = /^\/(?:$|download|privacy|terms|legal)/u;

const withoutQuery = (value: unknown) =>
  typeof value === "string" && /^https?:/u.test(value)
    ? value.replace(/[?#].*$/u, "")
    : value;

/** Tells the visits of the desktop app from the browser's. Versions up to 0.3.1 don't say which one they are. */
const seenIn = () => {
  const desktop = getDesktopBridge();
  return desktop
    ? {
        app: "desktop",
        ...(desktop.version && { app_version: desktop.version }),
      }
    : { app: "web" };
};

/**
 * What may leave the page. Before a yes, and after a no, only page views; clicks only on the
 * public pages. Never the query of an address: a sign-in flow keeps its state there, and the
 * inbox the ask that is open.
 */
export const onlyWhatWasAgreed: BeforeSendFn = (event) => {
  if (!event) {
    return null;
  }
  if (event.properties.$cookieless_mode && event.event !== "$pageview") {
    return null;
  }
  if (
    event.event === "$autocapture" &&
    !PUBLIC_PAGE.test(String(event.properties.$pathname))
  ) {
    return null;
  }
  return {
    ...event,
    properties: {
      ...Object.fromEntries(
        Object.entries(event.properties).map(([name, value]) => [
          name,
          withoutQuery(value),
        ])
      ),
      ...(event.event === "$pageview" && seenIn()),
    },
  };
};

const CONFIG = {
  api_host: "https://eu.i.posthog.com",
  // No flags are used, and this also keeps PostHog from fetching anything before a choice.
  advanced_disable_flags: true,
  // A click says where it landed, never what it read.
  mask_all_text: true,
  mask_all_element_attributes: true,
  before_send: onlyWhatWasAgreed,
  capture_pageview: "history_change",
  // No choice yet counts as a no: page views under an anonymous daily id made on PostHog's
  // servers, with nothing stored in the browser.
  cookieless_mode: "on_reject",
  opt_out_capturing_by_default: true,
  opt_out_capturing_persistence_type: "cookie",
  opt_out_persistence_by_default: true,
  // The CNIL's six months, for the choice and the identifier alike.
  cookie_expiration: 180,
  disable_session_recording: true,
  person_profiles: "never",
} satisfies Partial<PostHogConfig>;

type Choice = "pending" | "granted" | "denied";

interface Consent {
  /** Null while PostHog isn't running: no key on this server, or not loaded yet. */
  choice: Choice | null;
  /** The toast is showing. */
  asking: boolean;
}

const NOT_RUNNING: Consent = { choice: null, asking: false };

let client: PostHog | null = null;
let consent = NOT_RUNNING;
const listeners = new Set<() => void>();

const update = (next: Consent) => {
  consent = next;
  for (const listener of listeners) {
    listener();
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useConsent = () =>
  useSyncExternalStore(
    subscribe,
    () => consent,
    () => NOT_RUNNING
  );

export const startAnalytics = async (key: string) => {
  const { default: posthog } = await import("posthog-js");
  if (client) {
    return;
  }
  client = posthog.init(key, CONFIG);
  const choice = client.get_explicit_consent_status();
  update({ choice, asking: choice === "pending" });
};

export const chooseCookies = (choice: "granted" | "denied") => {
  if (choice === "granted") {
    client?.opt_in_capturing({ captureEventName: false });
  } else {
    client?.opt_out_capturing();
  }
  update({ choice, asking: false });
};

export const askAboutCookies = () => {
  if (client) {
    update({ ...consent, asking: true });
  }
};
