import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useInboxLayout } from "@/inbox/layout";

/** An open iPhone Duo, a tablet, or a window as wide: room for the list and the ask. */
const WIDE = 640;
const LIST_SHARE = 0.38;
/** The names of the four views fit in it. */
const LIST_MIN = 320;
const LIST_MAX = 360;

/**
 * How the window is split. Read at each render: a foldable changes its size while the app runs.
 * The cards need the whole width, so only the list has something beside it.
 */
export const usePanes = () => {
  const { width } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const isList = useInboxLayout() === "list";
  const room = width - left - right;
  return {
    isWide: isList && room >= WIDE,
    listWidth:
      left +
      Math.round(Math.min(LIST_MAX, Math.max(LIST_MIN, room * LIST_SHARE))),
  };
};
