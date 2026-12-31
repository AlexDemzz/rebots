import type { PostHog } from "posthog-js";

import { getDesktopBridge } from "@/lib/desktop";

import { onCrashSwitch, reportsCrashes } from "./crash-consent";
import { POSTHOG_CONFIG } from "./posthog-config";
import { whatLeaves } from "./what-leaves";

let key: string | null = null;
let client: PostHog | undefined;
const started = Promise.withResolvers<PostHog>();
/** The page asks again every few seconds, so a server that is down would send a report each time. */
const failedCalls = new Set<string>();

/** PostHog's own error tracking, apart from the client that counts pages: a report never carries its identifier. */
const start = async (posthogKey: string) => {
  const { default: posthog } = await import("posthog-js");
  client = posthog.init(
    posthogKey,
    {
      ...POSTHOG_CONFIG,
      capture_exceptions: true,
      // A random identifier until the page is closed, and nothing of it in the browser.
      persistence: "memory",
      cross_subdomain_cookie: false,
      capture_pageleave: false,
      before_send: (event) =>
        event && reportsCrashes() ? whatLeaves(event, "errors") : null,
    },
    "rebots-errors"
  );
  started.resolve(client);
};

const followSwitch = () => {
  const isOn = reportsCrashes();
  // The app's own process reports what fails outside the page.
  void getDesktopBridge()?.setCrashReports?.(isOn);
  if (client) {
    // Also drops what was waiting for the network to come back.
    client.__loaded = isOn;
  }
  if (key && isOn) {
    void start(key);
    key = null;
  }
};

/** Called once, by the root of every page. */
export const startCrashReports = (posthogKey: string) => {
  key = posthogKey;
  followSwitch();
  onCrashSwitch(followSwitch);
};

/** For an error that something has caught, which PostHog doesn't hear of by itself. Does nothing on the server. */
export const captureCrash = async (
  error: unknown,
  details?: { call?: string }
) => {
  const call = details?.call;
  if (
    typeof window === "undefined" ||
    !reportsCrashes() ||
    (call && failedCalls.has(call))
  ) {
    return;
  }
  if (call) {
    failedCalls.add(call);
  }
  const posthog = await started.promise;
  posthog.captureException(error, details);
};
