import { useEffect } from "react";
import { AppState } from "react-native";

import type { InboxLayout } from "@/inbox/layout";

import { count } from "./usage";

/** A shorter absence is the same visit: a page of a bot, the system's settings, another app at a glance. */
const SAME_VISIT_MS = 30_000;
/** The tap that opens the app is told before or after the app is in front. */
const TAP_MS = 1500;

let tappedAt = Number.NEGATIVE_INFINITY;

export const noteNotificationTap = () => {
  tappedAt = Date.now();
};

/** Follows the app from its launch. `onOpen` is told of each opening, once it is known what brought it. */
export const watchOpenings = (
  onOpen: (from: "notification" | "other") => void
) => {
  const opened = (isNewVisit: boolean) => {
    const openedAt = Date.now();
    setTimeout(() => {
      if (tappedAt > openedAt - TAP_MS) {
        onOpen("notification");
      } else if (isNewVisit) {
        onOpen("other");
      }
    }, TAP_MS);
  };

  let leftAt: number | undefined;
  opened(true);
  AppState.addEventListener("change", (state) => {
    if (state === "background") {
      leftAt = Date.now();
    } else if (state === "active" && leftAt !== undefined) {
      opened(Date.now() - leftAt >= SAME_VISIT_MS);
      leftAt = undefined;
    }
  });
};

let isWatching = false;
let shownLayout: InboxLayout | null = null;

/** Counts from the first time a layout is known, for as long as the app runs. */
export const useCountOpenings = (layout: InboxLayout | null) => {
  useEffect(() => {
    shownLayout = layout;
    if (layout && !isWatching) {
      isWatching = true;
      watchOpenings((from) => {
        if (shownLayout) {
          count("app_opened", { from, layout: shownLayout });
        }
      });
    }
  }, [layout]);
};
