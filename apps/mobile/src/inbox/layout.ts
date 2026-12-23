import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";

/** How the inbox shows what needs the owner. Chosen after signing in, then in the settings. */
export const LAYOUTS = ["list", "cards"] as const;
export type InboxLayout = (typeof LAYOUTS)[number];

export const LAYOUT_NAME: Record<InboxLayout, string> = {
  list: "List",
  cards: "Cards",
};

const KEY = "rebots-inbox-layout";

const read = () => {
  const saved = Storage.getItemSync(KEY);
  return LAYOUTS.find((layout) => layout === saved) ?? null;
};

let current = read();
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getLayout = () => current;

/** Null until the owner of this phone has chosen. */
export const useInboxLayout = () => useSyncExternalStore(subscribe, getLayout);

export const setInboxLayout = (layout: InboxLayout) => {
  current = layout;
  Storage.setItemSync(KEY, layout);
  for (const listener of listeners) {
    listener();
  }
};
