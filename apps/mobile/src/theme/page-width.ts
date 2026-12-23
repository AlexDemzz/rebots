import type { NativeStackNavigationOptions } from "expo-router";
import { Platform } from "react-native";

/**
 * An open iPhone Duo writes the title of a page at its leading edge, so the page starts there too and
 * takes the whole width. Tablets center the title, and a narrower page under it.
 */
export const isTitleLeading = Platform.OS === "ios" && !Platform.isPad;

/**
 * Android's title is at the leading edge until it is told otherwise. Both places are written out: an
 * option that is left out keeps its last value, on a phone that folds or when the layout changes.
 */
export const centeredTitle = (
  width: number,
  isCentered = true
): NativeStackNavigationOptions | undefined =>
  Platform.OS === "android"
    ? { headerTitleAlign: isCentered && width >= 720 ? "center" : "left" }
    : undefined;
