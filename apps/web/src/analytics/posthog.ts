import type { BeforeSendFn, PostHog, PostHogConfig } from "posthog-js";
import { useSyncExternalStore } from "react";

import { getDesktopBridge } from "@/lib/desktop";

import { daysLeft, readChoice, saveAnswer } from "./consent";
import type { Choice } from "./consent";
import type { Details, Events } from "./events";
import { forgetIds, refusedBefore } from "./stored-ids";
import { whatLeaves } from "./what-leaves";
import type { Scope } from "./what-leaves";

/**
 * Whether a browser counts its page views before an answer. False sends nothing until a yes; the
 * question and the privacy page then have to say so too.
 */
const COUNTS_BEFORE_ANSWER = true;

/** What may leave now. Null when nothing does. */
const scopeNow = (): Scope | null => {
  const choice = readChoice();
  if (choice === "granted") {
    return "usage";
  }
  return choice === "pending" && COUNTS_BEFORE_ANSWER && !getDesktopBridge()
    ? "pages"
    : null;
};

interface Consent {
  /** Null on a server that counts nothing. */
  choice: Choice | null;
  /** The question is open. Only a browser shows it. */
  asking: boolean;
}

interface Running {
  scope: Scope;
  client: PostHog;
  /** The last page it counted. */
  path?: string;
}

const NOT_RUNNING: Consent = { choice: null, asking: false };

let key: string | null = null;
let running: Running | null = null;
let consent = NOT_RUNNING;
const listeners = new Set<() => void>();

const show = (next: Consent) => {
  if (next.choice === consent.choice && next.asking === consent.asking) {
    return;
  }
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

const sendAs =
  (scope: Scope): BeforeSendFn =>
  (event) => {
    if (scopeNow() !== scope) {
      // Answered in another tab, or the answer got too old.
      void followChoice();
      return null;
    }
    return event && whatLeaves(event, scope);
  };

const SHARED = {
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

/** Compressing in the background would be too late for a page that is about to leave for another site. */
const AT_ONCE = { send_instantly: true };

const configOf = (scope: Scope): Partial<PostHogConfig> =>
  scope === "pages"
    ? {
        ...SHARED,
        before_send: sendAs(scope),
        // An anonymous daily id made on PostHog's servers, with nothing stored in the browser.
        cookieless_mode: "always",
        persistence: "memory",
        cross_subdomain_cookie: false,
        capture_pageleave: false,
      }
    : {
        ...SHARED,
        before_send: sendAs(scope),
        capture_pageleave: true,
        // The identifier goes with the yes it came from.
        cookie_expiration: daysLeft(),
      };

const stop = ({ client }: Running) => {
  client.set_config({
    capture_pageleave: false,
    // Its timers would write the identifier again.
    disable_persistence: true,
  });
  // Also drops what was waiting for the network to come back.
  client.__loaded = false;
};

/** Called for each page that is shown. One that comes before PostHog is counted once it runs. */
export const countPage = () => {
  const path = window.location.pathname;
  if (running && running.path !== path) {
    running.path = path;
    running.client.capture("$pageview", null, AT_ONCE);
  }
};

/** Makes PostHog follow the answer as it is now. Its code isn't even loaded while nothing may leave. */
const followChoice = async () => {
  if (!key) {
    return;
  }
  const scope = scopeNow();
  const choice = readChoice();
  show({
    choice,
    asking:
      choice === "pending" || (consent.asking && choice === consent.choice),
  });
  if (running && running.scope !== scope) {
    stop(running);
    running = null;
  }
  if (scope !== "usage") {
    await forgetIds(key);
  }
  if (!scope || running) {
    return;
  }
  const { default: posthog } = await import("posthog-js");
  if (running || scopeNow() !== scope) {
    return;
  }
  // A new name each time: a client that was stopped never starts again.
  const client = posthog.init(key, configOf(scope), `rebots-${Date.now()}`);
  running = { scope, client };
  countPage();
};

/** Called once, by the root of every page. */
export const startAnalytics = (posthogKey: string) => {
  if (key) {
    return;
  }
  key = posthogKey;
  const refusedAt = refusedBefore(key);
  if (refusedAt !== null && readChoice() === "pending") {
    // A no to less is a no to more, for as long as it had left. A yes to less is none.
    saveAnswer(false, refusedAt);
  }
  window.addEventListener("storage", () => {
    void followChoice();
  });
  void followChoice();
};

/** What happens before a yes is not kept for later. */
export const count = async <Name extends keyof Events>(
  name: Name,
  details: Details<Name>
) => {
  if (scopeNow() !== "usage") {
    return;
  }
  if (running?.scope !== "usage") {
    await followChoice();
  }
  running?.client.capture(name, details, AT_ONCE);
};

export const answerConsent = (isAllowed: boolean) => {
  saveAnswer(isAllowed);
  show({ choice: readChoice(), asking: false });
  void followChoice();
};

export const askAgain = () => {
  if (consent.choice !== null) {
    show({ ...consent, asking: true });
  }
};
