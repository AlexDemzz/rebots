import * as Haptics from "expo-haptics";

/** The few moments the app is felt. Never on scroll, navigation or anything that repeats. */
export const haptics = {
  /** An answer left, or a swipe passed the point where it counts. */
  commit: () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  },
  /** One choice among several. */
  select: () => {
    Haptics.selectionAsync();
  },
  succeed: () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  },
  fail: () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  },
};
