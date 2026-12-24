import { POSTHOG } from "@/lib/env";
import { firstScreen } from "@/lib/splash";

import type { Client } from "./client";
import { isAllowed, onConsentChange } from "./consent";
import { PURPOSES } from "./purposes";
import type { Purpose } from "./purposes";

let client: Client | undefined;
let allowed: Purpose[] = [];
let isHolding = false;

/** Starts PostHog once a yes was given and the first screen is there. Until then its code isn't even read. */
const connect = async () => {
  if (!POSTHOG) {
    return;
  }
  await firstScreen;
  if (!PURPOSES.some(isAllowed)) {
    return;
  }
  const [{ createClient }, { holdFatalErrors }] = await Promise.all([
    import("./client"),
    import("./errors"),
  ]);
  if (!PURPOSES.some(isAllowed)) {
    return;
  }
  if (!isHolding) {
    isHolding = true;
    // Before PostHog, which has to have the error first.
    holdFatalErrors(async () => {
      if (isAllowed("errors")) {
        await client?.flush();
      }
    });
  }
  client ??= createClient(POSTHOG);
  return client;
};

export const send = async (
  event: string,
  properties: Record<string, string>
) => {
  const current = await connect();
  current?.capture(event, properties);
};

const followConsent = () => {
  const before = allowed;
  allowed = PURPOSES.filter(isAllowed);
  if (before.some((purpose) => !allowed.includes(purpose))) {
    client?.close();
    client = undefined;
  }
  void connect();
};

/** Called once, by the root layout. */
export const startAnalytics = () => {
  allowed = PURPOSES.filter(isAllowed);
  void connect();
  return onConsentChange(followConsent);
};
