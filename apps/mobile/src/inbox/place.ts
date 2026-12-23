import type { InboxView } from "@rebots/client/types";
import { useSyncExternalStore } from "react";

/** Which list the inbox shows. The item screen walks through the same one. */
export interface InboxPlace {
  view: InboxView;
  sourceId: string | undefined;
}

let place: InboxPlace = { view: "needs", sourceId: undefined };
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getPlace = () => place;

export const useInboxPlace = () => useSyncExternalStore(subscribe, getPlace);

export const goToPlace = (next: Partial<InboxPlace>) => {
  place = { ...place, ...next };
  for (const listener of listeners) {
    listener();
  }
};
