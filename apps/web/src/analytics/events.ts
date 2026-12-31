import type { CaptureResult } from "posthog-js";

/** Every event of ours, with every value it can carry. Each is something no page view tells. */
const EVENTS = {
  /** A link that starts a download, or that opens the page of a phone app. */
  download_started: { system: ["macos", "windows", "linux", "ios", "android"] },
  /** A new account, once. */
  signed_up: {},
  /** The server took an "Allow" of the consent page. */
  agent_connected: {},
  /** The server took an answer. Taking an ask off the list is none. */
  answer_sent: { method: ["button", "written"] },
} as const satisfies Record<string, Record<string, readonly string[]>>;

export type Events = typeof EVENTS;
export type Details<Name extends keyof Events> = {
  [Detail in keyof Events[Name]]: Extract<
    Events[Name][Detail][keyof Events[Name][Detail] & number],
    string
  >;
};

/** What is left of an event of the table above: its listed values. Null for any other event. */
export const usageOf = ({ event, properties }: CaptureResult) => {
  const details = Object.entries(EVENTS).find(([name]) => name === event)?.[1];
  return details
    ? Object.fromEntries(
        Object.entries<readonly string[]>(details).flatMap(([name, values]) => {
          const value = values.find((known) => known === properties[name]);
          return value ? [[name, value]] : [];
        })
      )
    : null;
};
