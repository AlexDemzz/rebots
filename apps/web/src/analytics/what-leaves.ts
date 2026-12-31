import type { CaptureResult } from "posthog-js";

import { getDesktopBridge } from "@/lib/desktop";

import { addressOf, pageOf } from "./addresses";
import { errorReportOf } from "./errors";
import { usageOf } from "./events";

/** `pages` counts page views before an answer. `usage` is what a yes allows. */
export type UsageScope = "pages" | "usage";
export type Scope = UsageScope | "errors";

type Properties = CaptureResult["properties"];
type Clean = (value: unknown) => unknown;

const asIs: Clean = (value) =>
  ["string", "number", "boolean"].includes(typeof value) ? value : undefined;

const address: Clean = (value) =>
  value === "$direct" ? value : addressOf(String(value));

const page: Clean = (value) =>
  typeof value === "string" ? pageOf(value) : undefined;

/** The labels of a link we shared. Anything that doesn't look like one could be about a person. */
const label: Clean = (value) =>
  typeof value === "string" && /^[\w .~+-]{1,100}$/u.test(value)
    ? value
    : undefined;

const cleanAll = (names: string[], clean: Clean) =>
  Object.fromEntries(names.map((name) => [name, clean]));

/** What PostHog needs to count a visit without a cookie, and the page itself. */
const PAGES: Record<string, Clean> = {
  ...cleanAll(
    [
      "token",
      "distinct_id",
      "$cookieless_mode",
      "$process_person_profile",
      "$host",
      "$raw_user_agent",
      "$timezone",
      "$referring_domain",
    ],
    asIs
  ),
  $current_url: address,
  $pathname: page,
  $referrer: address,
};

const CAMPAIGN = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
];

const USAGE: Record<string, Clean> = {
  ...PAGES,
  ...cleanAll(
    [
      "$lib",
      "$lib_version",
      "$insert_id",
      "$time",
      "$device_id",
      "$session_id",
      "$window_id",
      "$pageview_id",
      "$prev_pageview_id",
      "$prev_pageview_duration",
      "$prev_pageview_last_scroll_percentage",
      "$prev_pageview_max_scroll_percentage",
      "$session_entry_host",
      "$session_entry_referring_domain",
      "$browser",
      "$browser_version",
      "$os",
      "$os_version",
      "$device_type",
      "$screen_height",
      "$screen_width",
      "$viewport_height",
      "$viewport_width",
    ],
    asIs
  ),
  $prev_pageview_pathname: page,
  $session_entry_pathname: page,
  $session_entry_url: address,
  $session_entry_referrer: address,
  ...cleanAll(
    CAMPAIGN.flatMap((name) => [name, `$session_entry_${name}`]),
    label
  ),
};

/** Around an error: the page and the browser it happened in. Its identifier is gone with the page, and is not the one of a visit. */
const ERRORS: Record<string, Clean> = {
  ...cleanAll(
    [
      "token",
      "distinct_id",
      "$process_person_profile",
      "$lib",
      "$lib_version",
      "$browser",
      "$browser_version",
      "$os",
      "$os_version",
      "$device_type",
    ],
    asIs
  ),
  $current_url: address,
  $pathname: page,
};

const LISTED: Record<Scope, Record<string, Clean>> = {
  pages: PAGES,
  usage: USAGE,
  errors: ERRORS,
};

const cleaned = (properties: Properties, listed: Record<string, Clean>) =>
  Object.fromEntries(
    Object.entries(listed).flatMap(([name, clean]) => {
      const value = clean(properties[name]);
      return value === undefined ? [] : [[name, value]];
    })
  );

/** Tells the desktop app from a browser. Versions up to 0.3.1 don't say which one they are. */
const seenIn = () => {
  const desktop = getDesktopBridge();
  return desktop
    ? {
        app: "desktop",
        ...(desktop.version && { app_version: desktop.version }),
      }
    : { app: "web" };
};

/** What is left of an event for its scope, or null when it isn't one of its own. */
const detailsOf = (event: CaptureResult, scope: Scope) => {
  if (scope === "errors") {
    return errorReportOf(event);
  }
  if (event.event === "$pageview") {
    return {};
  }
  if (scope === "pages") {
    return null;
  }
  return event.event === "$pageleave" ? {} : usageOf(event);
};

/** The last thing an event goes through. An event, a detail or a value that isn't listed here stays in the browser. */
export const whatLeaves = (
  event: CaptureResult,
  scope: Scope
): CaptureResult | null => {
  const details = detailsOf(event, scope);
  return (
    details && {
      uuid: event.uuid,
      event: event.event,
      timestamp: event.timestamp,
      properties: {
        ...cleaned(event.properties, LISTED[scope]),
        $geoip_disable: true,
        ...seenIn(),
        ...details,
      },
    }
  );
};
