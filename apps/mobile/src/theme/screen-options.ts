import type { NativeStackNavigationOptions } from "expo-router";

import { isTitleLeading } from "./page-width";

const isIos = process.env.EXPO_OS === "ios";

/** A short choice over the current screen, as tall as its content. Never for a text field: Android sheets don't follow the keyboard. */
export const SHEET = {
  presentation: "formSheet",
  sheetAllowedDetents: "fitToContents",
  sheetGrabberVisible: true,
  // Android draws no header inside a sheet, so each sheet writes its own title.
  headerShown: false,
  sheetCornerRadius: isIos ? undefined : 28,
} satisfies NativeStackNavigationOptions;

/** The first screen of a tab: a large title that folds away on iOS, a plain one on Android. */
export const TAB_ROOT = {
  headerLargeTitleEnabled: isIos,
  headerLargeTitleShadowVisible: false,
  headerShadowVisible: false,
} satisfies NativeStackNavigationOptions;

/** Over the cards: they don't scroll, so nothing goes behind it. The title is as large as on the other tabs. */
export const CARDS_HEADER = {
  headerLargeTitleEnabled: isTitleLeading,
  headerLargeTitleShadowVisible: false,
  headerShadowVisible: false,
  headerTransparent: false,
} satisfies NativeStackNavigationOptions;
