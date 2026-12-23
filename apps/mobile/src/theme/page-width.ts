import type { NativeStackNavigationOptions } from "expo-router";
import { Platform } from "react-native";

/**
 * An open iPhone Duo writes the title of a page at its leading edge, so the page starts there too and
 * takes the whole width. Tablets center the title, and a narrower page under it.
 */
export const isTitleLeading = Platform.OS === "ios" && !Platform.isPad;

/** For Android, whose title is at the leading edge until it is told otherwise. */
export const centeredTitle = (
  width: number
): NativeStackNavigationOptions | undefined =>
  Platform.OS === "android" && width >= 720
    ? { headerTitleAlign: "center" }
    : undefined;
