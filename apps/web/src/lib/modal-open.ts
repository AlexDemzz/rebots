import { useEffect, useSyncExternalStore } from "react";

let openModals = 0;
const listeners = new Set<() => void>();

const emit = () => {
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

/** True while any dialog that pauses the app's hotkeys is open. */
export const useModalOpen = () =>
  useSyncExternalStore(
    subscribe,
    () => openModals > 0,
    () => false
  );

export const useTrackModal = (open: boolean) => {
  useEffect(() => {
    if (!open) {
      return;
    }
    openModals += 1;
    emit();
    return () => {
      openModals -= 1;
      emit();
    };
  }, [open]);
};
