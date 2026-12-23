import { cn } from "heroui-native/utils";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** The part of the visible screen the answers may take. The question keeps the rest. */
const SHARE = 0.6;
/** Room for a reply being written, on a phone on its side. */
const LOWEST = 104;
const GAP = 12;

/**
 * How far below the top of the keyboard the dock's place ends. On a page that is the dock's own
 * padding for the home indicator, and in a pane all that the pane keeps clear below it.
 */
export const useDockOverlap = (paneBottom: number | undefined) => {
  const { bottom } = useSafeAreaInsets();
  return paneBottom ?? Math.max(bottom, GAP) - GAP;
};

/**
 * Holds the answers at the bottom of the screen and on top of the keyboard. It lies over the whole
 * screen and grows upward: a view of its own size would jump each time a reply takes a new line.
 */
export const AnswerDock = ({
  headerHeight,
  height,
  paneBottom,
  children,
}: {
  /** What the header takes at the top. */
  headerHeight: number;
  /** Told how high the dock stands, for the content to scroll clear of it. */
  height: SharedValue<number>;
  /** Set in a pane, which keeps clear of the screen's edges itself: what it leaves below the dock. */
  paneBottom?: number;
  children: ReactNode;
}) => {
  const window = useWindowDimensions();
  const overlap = useDockOverlap(paneBottom);
  const isPane = paneBottom !== undefined;
  const keyboard = useReanimatedKeyboardAnimation();
  const room = window.height - headerHeight;

  // The padding never changes with the keyboard: the dock would land low, then jump.
  const overKeyboard = useAnimatedStyle(() => {
    const lift = keyboard.height.get();
    // Folding a phone takes the keyboard away and leaves its progress at 1. The height is right.
    const sunk = lift === 0 ? 0 : keyboard.progress.get() * overlap;
    return { transform: [{ translateY: lift + sunk }] };
  });
  const cap = useAnimatedStyle(() => {
    const lift = keyboard.height.get();
    const hidden = isPane || lift === 0 ? 0 : keyboard.progress.get() * overlap;
    return { maxHeight: Math.max(LOWEST, (room + lift) * SHARE) + hidden };
  });

  useEffect(() => () => height.set(0), [height]);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, overKeyboard]}
    >
      <View pointerEvents="box-none" className="flex-1 justify-end">
        <Animated.View
          style={cap}
          onLayout={({ nativeEvent }) => height.set(nativeEvent.layout.height)}
        >
          <View
            className={cn(
              "bg-surface border-hairline shrink border-t pt-3",
              isPane ? "px-4 pb-3" : "px-safe-offset-4 pb-safe-or-3"
            )}
          >
            <View className="w-full max-w-160 shrink self-center">
              {children}
            </View>
          </View>
        </Animated.View>
      </View>
    </Animated.View>
  );
};
