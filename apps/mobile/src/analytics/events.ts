import type { CaptureEvent } from "./client";

/** Every event the app counts, with every value it can carry. Nothing else leaves the phone. */
const EVENTS = {
  /** A launch, or a return after a while (openings.ts). */
  app_opened: { from: ["notification", "other"], layout: ["list", "cards"] },
  /** The server took an answer. Taking an ask off the list is none. */
  answer_sent: { method: ["swipe", "button", "written"] },
  /** The server took a snooze. */
  snoozed: {},
  /** A source let a bot in while the owner was connecting one: the server took an "Allow". */
  agent_connected: {},
  /** The system's question was answered. */
  notifications_answered: { result: ["granted", "denied"] },
} as const satisfies Record<string, Record<string, readonly string[]>>;

export type Events = typeof EVENTS;
export type Details<Name extends keyof Events> = {
  [Detail in keyof Events[Name]]: Extract<
    Events[Name][Detail][keyof Events[Name][Detail] & number],
    string
  >;
};

/** What is left of an event of the table above: its listed values. Null for any other event. */
export const usageOf = ({ event, properties }: CaptureEvent) => {
  const details = Object.entries(EVENTS).find(([name]) => name === event)?.[1];
  return details
    ? Object.fromEntries(
        Object.entries<readonly string[]>(details).flatMap(([name, values]) => {
          const value = values.find((known) => known === properties?.[name]);
          return value ? [[name, value]] : [];
        })
      )
    : null;
};
