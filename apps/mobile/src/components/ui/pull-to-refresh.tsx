import { useState } from "react";
import type { RefreshControlProps } from "react-native";
import { RefreshControl } from "react-native";
import { useCSSVariable } from "uniwind";

/** The system's pull to refresh, for a scroll view's `refreshControl`. It turns until `onPull` is done. */
export const PullToRefresh = ({
  onPull,
  ...props
}: { onPull: () => Promise<unknown> } & Omit<
  RefreshControlProps,
  "refreshing" | "onRefresh"
>) => {
  const [isPulling, setIsPulling] = useState(false);
  const [foreground, overlay] = useCSSVariable([
    "--color-foreground",
    "--color-overlay",
  ]).map(String);
  return (
    <RefreshControl
      {...props}
      refreshing={isPulling}
      onRefresh={async () => {
        setIsPulling(true);
        await onPull();
        setIsPulling(false);
      }}
      // Android only: its disc stays white in the dark otherwise.
      colors={foreground ? [foreground] : undefined}
      progressBackgroundColor={overlay}
    />
  );
};
