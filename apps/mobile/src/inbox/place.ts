import type { InboxView } from "@rebots/client/types";
import { useSyncExternalStore } from "react";

import { selectItem } from "@/panes/selected";

/** Which list the inbox shows. The item screen walks through the same one. Only the inbox itself is shown by source. */
export interface InboxPlace {
  view: InboxView;
  sourceId: string | undefined;
}

/** What the list is asked with. Everything that reads it must ask the same, or it reads another. */
export const listInput = ({ view, sourceId }: InboxPlace) => ({
  view,
  sourceId,
  // The most the server gives. Its own default stops at 100 without saying so.
  limit: 200,
});

const HOME: InboxPlace = { view: "needs", sourceId: undefined };

let place = HOME;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getPlace = () => place;

export const useInboxPlace = () => useSyncExternalStore(subscribe, getPlace);

export const isHome = ({ view, sourceId }: InboxPlace) =>
  view === HOME.view && sourceId === HOME.sourceId;

export const goToPlace = (next: InboxPlace) => {
  const previous = place;
  place = next;
  if (place.view === previous.view && place.sourceId === previous.sourceId) {
    return;
  }
  // The ask that was open belonged to the list that is left.
  selectItem(undefined);
  for (const listener of listeners) {
    listener();
  }
};

export const goHome = () => goToPlace(HOME);
