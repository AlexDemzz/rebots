import { useSyncExternalStore } from "react";

/** The open state of a dialog that is mounted once and opened from anywhere. */
export const createDialogStore = () => {
  let isOpen = false;
  const listeners = new Set<() => void>();

  const setOpen = (open: boolean) => {
    isOpen = open;
    for (const listener of listeners) {
      listener();
    }
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const useOpen = () =>
    useSyncExternalStore(
      subscribe,
      () => isOpen,
      () => false
    );

  return { setOpen, useOpen };
};
