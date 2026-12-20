import { useSyncExternalStore } from "react";

// The API shows a key once. Until the source's first item arrives, setup keeps
// it in sessionStorage so closing the dialog or reloading doesn't lose the
// prompt. The dialog and the source page forget it once the source is connected.

const storageKey = (sourceId: string) => `openloops:setup-key:${sourceId}`;
const listeners = new Set<() => void>();
// Fallback for browsers that block storage: the key then survives until reload.
const memory = new Map<string, string>();

const notify = () => {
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

const read = (sourceId: string): string | null => {
  try {
    return (
      window.sessionStorage.getItem(storageKey(sourceId)) ??
      memory.get(sourceId) ??
      null
    );
  } catch {
    return memory.get(sourceId) ?? null;
  }
};

export const storeSetupKey = (sourceId: string, key: string) => {
  memory.set(sourceId, key);
  try {
    window.sessionStorage.setItem(storageKey(sourceId), key);
  } catch {
    // Storage is blocked: the in-memory copy is enough until a reload.
  }
  notify();
};

export const clearSetupKey = (sourceId: string) => {
  memory.delete(sourceId);
  try {
    window.sessionStorage.removeItem(storageKey(sourceId));
  } catch {
    // Nothing to clear.
  }
  notify();
};

export const useSetupKey = (sourceId: string | undefined): string | null =>
  useSyncExternalStore(
    subscribe,
    () => (sourceId ? read(sourceId) : null),
    () => null
  );
