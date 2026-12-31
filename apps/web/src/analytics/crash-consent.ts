import { useSyncExternalStore } from "react";

import { readChoice } from "./consent";

const KEY = "rebots-crash-reports";

/**
 * Whether crashes are reported before anyone has chosen. A report holds no identifier, and nothing is
 * stored in the browser to send it. False asks for a yes first; the privacy page then has to say so.
 */
const REPORTS_BY_DEFAULT = true;

const listeners = new Set<() => void>();

/** Holds the choice of a browser that saves nothing, for as long as the page is open. */
let unsaved: boolean | null = null;

const readSwitch = () => {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === null ? unsaved : saved === "on";
  } catch {
    return unsaved;
  }
};

/** Without a choice of its own, a no to the cookie question is a no to this too, also one from before there was this switch. */
export const reportsCrashes = () =>
  readSwitch() ?? (REPORTS_BY_DEFAULT && readChoice() !== "denied");

/** Kept until it is changed: a no doesn't get too old. */
export const switchCrashReports = (isOn: boolean) => {
  try {
    localStorage.setItem(KEY, isOn ? "on" : "off");
    unsaved = null;
  } catch {
    unsaved = isOn;
  }
  for (const listener of listeners) {
    listener();
  }
};

export const onCrashSwitch = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

export const useReportsCrashes = () =>
  useSyncExternalStore(onCrashSwitch, reportsCrashes, () => REPORTS_BY_DEFAULT);
