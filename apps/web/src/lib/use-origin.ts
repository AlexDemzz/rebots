import { useSyncExternalStore } from "react";

const subscribe = () => () => {
  // The origin cannot change while the page is open.
};

export const useOrigin = (): string =>
  useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => ""
  );
