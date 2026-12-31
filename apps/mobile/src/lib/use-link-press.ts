import { useRef } from "react";
import type { GestureResponderEvent } from "react-native";

import { openUrl } from "./open-url";

/** As far as a finger moves before a card takes it for a swipe. */
const MOVED = 10;

/** Whether the finger moved the card. A screen reader's press has no place on the screen, and moves nothing. */
export const isSwipe = (from: number, to: number | undefined) =>
  to !== undefined && Math.abs(to - from) >= MOVED;

/** iOS still counts a swipe that starts on a link as a press of it, and would open its page over the next card. */
export const useLinkPress = (href: string | undefined) => {
  const start = useRef(0);
  if (!href) {
    return;
  }
  return {
    accessibilityRole: "link",
    onPressIn: ({ nativeEvent }: GestureResponderEvent) => {
      start.current = nativeEvent.pageX;
    },
    onPress: ({ nativeEvent }: GestureResponderEvent) => {
      if (!isSwipe(start.current, nativeEvent.pageX)) {
        openUrl(href);
      }
    },
  } as const;
};
