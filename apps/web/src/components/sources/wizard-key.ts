import { useSyncExternalStore } from "react";

// The key is shown once by the API. The wizard keeps it in sessionStorage so a
// reload in the middle of onboarding doesn't lose it, and forgets it at the end.

export interface WizardKey {
  key: string;
  saved: boolean;
}

const storageKey = (sourceId: string) => `openloops:new-key:${sourceId}`;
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

const parse = (raw: string | null): WizardKey | null => {
  if (!raw) {
    return null;
  }
  try {
    const value: unknown = JSON.parse(raw);
    if (
      typeof value === "object" &&
      value !== null &&
      "key" in value &&
      typeof value.key === "string"
    ) {
      return {
        key: value.key,
        saved: "saved" in value && value.saved === true,
      };
    }
  } catch {
    // A corrupt entry is the same as no entry.
  }
  return null;
};

export const storeWizardKey = (sourceId: string, value: WizardKey) => {
  const raw = JSON.stringify(value);
  memory.set(sourceId, raw);
  try {
    window.sessionStorage.setItem(storageKey(sourceId), raw);
  } catch {
    // Storage is blocked: the in-memory copy is enough until a reload.
  }
  notify();
};

export const clearWizardKey = (sourceId: string) => {
  memory.delete(sourceId);
  try {
    window.sessionStorage.removeItem(storageKey(sourceId));
  } catch {
    // Nothing to clear.
  }
  notify();
};

export const useWizardKey = (sourceId: string | undefined): WizardKey | null =>
  parse(
    useSyncExternalStore(
      subscribe,
      () => (sourceId ? read(sourceId) : null),
      () => null
    )
  );
