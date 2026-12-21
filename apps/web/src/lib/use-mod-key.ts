import { useSyncExternalStore } from "react";

const noSubscription = () => () => {
  // The user agent doesn't change while the page is open.
};

const isApple = () =>
  /Macintosh|Mac OS X|iPhone|iPad/u.test(navigator.userAgent);

/**
 * The modifier key that goes with Enter and the like, as the visitor's keyboard labels it.
 * The server renders Ctrl and the client corrects it on Apple devices.
 */
export const useModKey = () =>
  useSyncExternalStore(
    noSubscription,
    () => (isApple() ? "⌘" : "Ctrl"),
    () => "Ctrl"
  );
