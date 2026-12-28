import { PAGE_SIZE } from "@rebots/client/paging";
import type { InboxView } from "@rebots/client/types";
import { useSyncExternalStore } from "react";

import { selectItem } from "@/panes/selected";

/** Which list the inbox shows. The item screen walks through the same one. Only the inbox itself is shown by source. */
export interface InboxPlace {
  view: InboxView;
  sourceId: string | undefined;
  /** How many rows it shows, once "Show more" was pressed. */
  limit?: number;
}

const HOME: InboxPlace = { view: "needs", sourceId: undefined };

let place = HOME;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const tell = () => {
  for (const listener of listeners) {
    listener();
  }
};

const getPlace = () => place;

export const useInboxPlace = () => useSyncExternalStore(subscribe, getPlace);

export const isHome = ({ view, sourceId }: InboxPlace) =>
  view === HOME.view && sourceId === HOME.sourceId;

export const goToPlace = (next: InboxPlace) => {
  if (place.view === next.view && place.sourceId === next.sourceId) {
    return;
  }
  place = next;
  // The ask that was open belonged to the list that is left.
  selectItem(undefined);
  tell();
};

export const showMore = () => {
  place = { ...place, limit: (place.limit ?? PAGE_SIZE) + PAGE_SIZE };
  tell();
};

export const goHome = () => goToPlace(HOME);
