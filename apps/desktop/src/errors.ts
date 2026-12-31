import path from "node:path";

import { app } from "electron";
import { PostHog } from "posthog-node";
import type { EventMessage } from "posthog-node";

// The public token of rebots.app's project, the same as in packages/infra/alchemy.run.ts.
const POSTHOG_KEY = "phc_zRwymYVfsLbLSCupK9dShBscV99SzwnApocStGsE59GC";
/** Names a stand-in for PostHog to test with, from a server or a build that reports nothing otherwise. */
const TEST_HOST = process.env.REBOTS_POSTHOG_HOST;
/** The ends of a window's process that nobody asked for. */
const WINDOW_FAILURES = new Set([
  "abnormal-exit",
  "crashed",
  "integrity-failure",
  "launch-failed",
  "memory-eviction",
  "oom",
]);
const LISTED = [
  "$exception_level",
  "$lib",
  "$lib_version",
  "$os",
  "$os_version",
  "$process_person_profile",
  "reason",
];

interface Frame {
  filename?: string;
}

interface Exception {
  type: string;
  value: string;
  stacktrace?: { frames?: Frame[] };
}

/** A file's path starts with the folders of the person's computer, so only its place in the app is kept. */
const inApp = (frame: Frame) => {
  const file = path.relative(
    app.getAppPath(),
    path.resolve(frame.filename ?? "")
  );
  return file.startsWith("..") || path.isAbsolute(file)
    ? []
    : [{ ...frame, filename: file.replaceAll("\\", "/"), abs_path: undefined }];
};

/** What is left of an error: its kind and where it happened. Its message can hold anything, so it stays here. */
const onlyTheError = (event: EventMessage): EventMessage => {
  const properties = event.properties ?? {};
  const errors: Exception[] = properties.$exception_list ?? [];
  return {
    ...event,
    properties: {
      ...Object.fromEntries(LISTED.map((name) => [name, properties[name]])),
      $geoip_disable: true,
      app: "desktop",
      app_version: app.getVersion(),
      $exception_list: errors.map((error) => ({
        ...error,
        value: error.type,
        stacktrace: {
          ...error.stacktrace,
          frames: (error.stacktrace?.frames ?? []).flatMap(inApp),
        },
      })),
    },
  };
};

/** Reports what fails outside the page, which reports its own. `isAllowed` is asked for each error. */
export const watchErrors = (isAllowed: () => boolean) => {
  const posthog = new PostHog(POSTHOG_KEY, {
    host: TEST_HOST ?? "https://eu.i.posthog.com",
    enableExceptionAutocapture: true,
    flushAt: 1,
    beforeSend: (event) =>
      event && (TEST_HOST || app.isPackaged) && isAllowed()
        ? onlyTheError(event)
        : null,
  });
  // With PostHog listening, Electron no longer says anything of the first, and PostHog only hears of
  // the second when the app listens too.
  process.on("uncaughtException", (error) => {
    console.error("Uncaught error", error);
  });
  process.on("unhandledRejection", (reason) => {
    console.error("Unhandled rejection", reason);
  });
  app.on("render-process-gone", (_event, _contents, { reason }) => {
    if (WINDOW_FAILURES.has(reason)) {
      const error = new Error(reason);
      error.name = "RenderProcessGone";
      posthog.captureException(error, { properties: { reason } });
    }
  });
  return posthog;
};
