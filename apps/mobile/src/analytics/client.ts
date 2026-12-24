import { noop } from "@tanstack/react-query";
import PostHog from "posthog-react-native";
import type { PostHogOptions } from "posthog-react-native";

import { isAllowed } from "./consent";
import { errorReportOf } from "./errors";
import { usageOf } from "./events";
import { PURPOSES } from "./purposes";
import type { Purpose } from "./purposes";

type Fetch = PostHog["fetch"];
type BeforeSend = Exclude<
  NonNullable<PostHogOptions["before_send"]>,
  readonly unknown[]
>;
export type CaptureEvent = Parameters<BeforeSend>[0];

/** Each makes of an event the only properties that may leave for its purpose, or null when the event is not its own. */
const PART_OF: Record<
  Purpose,
  (event: CaptureEvent) => CaptureEvent["properties"] | null
> = {
  usage: usageOf,
  errors: errorReportOf,
};

/** What every event says: the system and the version of the app. */
const ABOUT_THE_APP = new Set(["$app_build", "$app_version", "$os_name"]);

const aboutTheApp = <Value>(properties: Record<string, Value> = {}) =>
  Object.fromEntries(
    Object.entries(properties).filter(([name]) => ABOUT_THE_APP.has(name))
  );

/** The last thing an event goes through. What isn't listed for a purpose with a yes stays on the phone. */
export const onlyWhatWasAllowed = (
  event: CaptureEvent
): CaptureEvent | null => {
  for (const purpose of PURPOSES) {
    const properties = isAllowed(purpose) ? PART_OF[purpose](event) : null;
    if (properties) {
      return {
        uuid: event.uuid,
        event: event.event,
        timestamp: event.timestamp,
        options: { process_person_profile: false },
        properties: {
          ...aboutTheApp(event.properties),
          $geoip_disable: true,
          ...properties,
        },
      };
    }
  }
  return null;
};

export class Client extends PostHog {
  private isClosed = false;

  override fetch(...[url, options]: Parameters<Fetch>): ReturnType<Fetch> {
    // The settings of the PostHog project change nothing in the app, so they are not fetched.
    if (this.isClosed || url.endsWith("/config")) {
      return Promise.reject(new Error("Not sent"));
    }
    return super.fetch(url, options);
  }

  /** Nothing leaves after this, not even what was waiting for the network. */
  close() {
    this.isClosed = true;
    void this.optOut();
    void this.shutdown(0).catch(noop);
  }
}

export const createClient = ({ key, host }: { key: string; host: string }) =>
  new Client(key, {
    host,
    // A new random id each time the app starts, and nothing of it on the phone.
    persistence: "memory",
    personProfiles: "never",
    setDefaultPersonProperties: false,
    disableGeoip: true,
    captureAppLifecycleEvents: false,
    enableSessionReplay: false,
    disableSurveys: true,
    preloadFeatureFlags: false,
    disableRemoteFeatureFlags: true,
    sendFeatureFlagEvent: false,
    disableCompression: true,
    // iOS would add the languages of the phone.
    requestHeaders: { "Accept-Language": "*" },
    before_send: onlyWhatWasAllowed,
    errorTracking: {
      autocapture: {
        uncaughtExceptions: true,
        unhandledRejections: true,
        console: false,
        nativeCrashes: false,
      },
      exceptionSteps: { enabled: false },
    },
  });
