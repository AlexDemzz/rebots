import { useSyncExternalStore } from "react";

/** The ask open beside the list. On a narrow screen an ask is a page of its own, and nothing is selected. */
let selectedId: string | undefined;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getSelected = () => selectedId;

export const useSelectedItem = () =>
  useSyncExternalStore(subscribe, getSelected);

export const selectItem = (id: string | undefined) => {
  selectedId = id;
  for (const listener of listeners) {
    listener();
  }
};
