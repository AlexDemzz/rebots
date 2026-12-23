import { useRef, useState } from "react";
import type { ScrollViewProps } from "react-native";
import { RefreshControl } from "react-native";
import { useCSSVariable } from "uniwind";

export type PullToRefreshProps = Pick<
  ScrollViewProps,
  | "refreshControl"
  | "onScrollBeginDrag"
  | "onMomentumScrollBegin"
  | "onMomentumScrollEnd"
>;

/** A return takes about 0.6 s. Past this, its end was missed, and the spinner must stop anyway. */
const LONGEST_RETURN_MS = 1000;

/**
 * The system's pull to refresh, as props for a scroll view. It turns until `onPull` is done.
 *
 * On iOS, once the finger lets go, the page slows down towards the place of the spinner. Stopping
 * the spinner on the way pushes the page a second time, which shows as a stutter: an answer that
 * comes during this return stops the spinner at its end.
 */
export const usePullToRefresh = (
  onPull: () => Promise<unknown>
): PullToRefreshProps => {
  const [isPulling, setIsPulling] = useState(false);
  const isReturning = useRef(false);
  const isDone = useRef(false);
  const [foreground, overlay] = useCSSVariable([
    "--color-foreground",
    "--color-overlay",
  ]).map(String);

  const endReturn = () => {
    isReturning.current = false;
    if (isDone.current) {
      isDone.current = false;
      setIsPulling(false);
    }
  };

  const refresh = async () => {
    setIsPulling(true);
    // A refresh that fails stops the spinner too.
    await Promise.allSettled([onPull()]);
    isDone.current = true;
    if (isReturning.current) {
      setTimeout(endReturn, LONGEST_RETURN_MS);
    } else {
      endReturn();
    }
  };

  return {
    // Android moves its spinner over a page that stays still.
    ...(process.env.EXPO_OS === "ios" && {
      onMomentumScrollBegin: () => {
        isReturning.current = true;
      },
      onMomentumScrollEnd: endReturn,
      // A finger can catch the page on its way, and iOS then sends no end.
      onScrollBeginDrag: endReturn,
    }),
    refreshControl: (
      <RefreshControl
        refreshing={isPulling}
        onRefresh={refresh}
        // Android only: its disc stays white in the dark otherwise.
        colors={foreground ? [foreground] : undefined}
        progressBackgroundColor={overlay}
      />
    ),
  };
};
