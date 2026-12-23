import { useSyncExternalStore } from "react";

import { platformFromNavigator } from "./downloads";
import type { DesktopPlatform } from "./downloads";

// Detected once per page: the user agent doesn't change while it is open.
let detection: { platform: DesktopPlatform | null } | undefined;
const listeners = new Set<() => void>();

// Chromium tells a Mac's architecture through a client hint; Safari and Firefox don't, so
// a Mac there keeps the Apple silicon build and the menu offers Intel.
const refineMacArchitecture = async (uaData: NavigatorUAData) => {
  try {
    const { architecture } = await uaData.getHighEntropyValues([
      "architecture",
    ]);
    if (architecture === "x86") {
      detection = { platform: "macos-x64" };
      for (const listener of listeners) {
        listener();
      }
    }
  } catch {
    // The hint was refused: the guess stands.
  }
};

const detect = (): DesktopPlatform | null => {
  const platform = platformFromNavigator(navigator);
  if (platform === "macos-arm64" && navigator.userAgentData) {
    void refineMacArchitecture(navigator.userAgentData);
  }
  return platform;
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => {
  detection ??= { platform: detect() };
  return detection.platform;
};

/**
 * The build for the visitor's system, or null on a phone or an unknown system. The server
 * and the hydration render `requested`, what requestPlatform read, so the button doesn't
 * change once the page runs.
 */
export const useDetectedPlatform = (requested: DesktopPlatform | null = null) =>
  useSyncExternalStore(subscribe, getSnapshot, () => requested);
