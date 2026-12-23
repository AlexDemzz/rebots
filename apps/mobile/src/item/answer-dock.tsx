import { useEffect } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import {
  KeyboardStickyView,
  useReanimatedKeyboardAnimation,
} from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** The part of the visible screen the answers may take. The question keeps the rest. */
const SHARE = 0.6;
/** Room for a reply being written, on a phone on its side. */
const LOWEST = 104;
const GAP = 12;

/** How much of the dock goes behind the keyboard: its padding for the home indicator. */
export const useDockOverlap = () =>
  Math.max(useSafeAreaInsets().bottom, GAP) - GAP;

/**
 * Holds the answers at the bottom of the screen and on top of the keyboard. It lies over the whole
 * screen and grows upward: a view of its own size would jump each time a reply takes a new line.
 */
export const AnswerDock = ({
  headerHeight,
  height,
  children,
}: {
  /** What the header covers at the top. */
  headerHeight: number;
  /** Told how high the dock stands, for the content to scroll clear of it. */
  height: SharedValue<number>;
  children: ReactNode;
}) => {
  const window = useWindowDimensions();
  const overlap = useDockOverlap();
  const keyboard = useReanimatedKeyboardAnimation();
  const room = window.height - headerHeight;

  const cap = useAnimatedStyle(() => ({
    maxHeight:
      Math.max(LOWEST, (room + keyboard.height.get()) * SHARE) +
      keyboard.progress.get() * overlap,
  }));

  useEffect(() => () => height.set(0), [height]);

  return (
    <KeyboardStickyView
      pointerEvents="box-none"
      style={StyleSheet.absoluteFill}
      // The padding never changes with the keyboard: the dock would land low, then jump.
      offset={{ closed: 0, opened: overlap }}
    >
      <View pointerEvents="box-none" className="flex-1 justify-end">
        <Animated.View
          style={cap}
          onLayout={({ nativeEvent }) => height.set(nativeEvent.layout.height)}
        >
          <View className="bg-surface border-hairline pb-safe-or-3 px-safe-offset-4 shrink border-t pt-3">
            <View className="w-full max-w-160 shrink self-center">
              {children}
            </View>
          </View>
        </Animated.View>
      </View>
    </KeyboardStickyView>
  );
};
