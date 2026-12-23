import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";

/** One of a few options, kept on this device. Null until one was picked. */
export const savedChoice = <Option extends string>(
  key: string,
  options: readonly Option[]
) => {
  const saved = Storage.getItemSync(key);
  let current = options.find((option) => option === saved) ?? null;
  const listeners = new Set<() => void>();

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const get = () => current;

  return {
    get,
    set: (option: Option) => {
      current = option;
      Storage.setItemSync(key, option);
      for (const listener of listeners) {
        listener();
      }
    },
    useChoice: () => useSyncExternalStore(subscribe, get),
  };
};
