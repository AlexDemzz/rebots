import { cn } from "heroui-native/utils";
import type { ReactNode } from "react";
import { useWindowDimensions, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { haptics } from "@/lib/haptics";

/** Part of the width a card must cross, counting where its speed would take it. */
const COMMIT_AT = 0.36;
/** How long a flick keeps going, in seconds of its own speed. */
const GLIDE = 0.12;
const RESISTANCE = 0.16;
const TILT_DEGREES = 5;
const BEHIND_SCALE = 0.05;
const BEHIND_DROP = 11;

const LAYER = ["z-30", "z-20", "z-10"];

export type SwipeSide = "left" | "right";

const settle = { duration: 380, dampingRatio: 0.82 };

const Stamp = ({
  side,
  x,
  commitAt,
  children,
}: {
  side: SwipeSide;
  x: SharedValue<number>;
  commitAt: number;
  children: ReactNode;
}) => {
  const sign = side === "right" ? 1 : -1;
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(
      x.get() * sign,
      [commitAt * 0.15, commitAt * 0.7],
      [0, 1],
      Extrapolation.CLAMP
    ),
  }));
  return (
    <Animated.View
      pointerEvents="none"
      className={cn("absolute top-5", side === "right" ? "left-5" : "right-5")}
      style={style}
    >
      {children}
    </Animated.View>
  );
};

/**
 * One card of the pile. The top one follows the finger; the ones behind come forward as it leaves.
 * A side without a stamp has nothing to say, and the card resists there.
 */
export const SwipeCard = ({
  depth,
  progress,
  right,
  left,
  onSwipe,
  children,
}: {
  /** 0 for the top card. */
  depth: number;
  /** How far the top card is on its way out, from 0 to 1. Shared by the pile. */
  progress: SharedValue<number>;
  right: ReactNode | null;
  left: ReactNode | null;
  onSwipe: (side: SwipeSide) => void;
  children: ReactNode;
}) => {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const x = useSharedValue(0);
  const armed = useSharedValue(false);
  const isTop = depth === 0;
  const commitAt = width * COMMIT_AT;
  const canRight = right !== null;
  const canLeft = left !== null;

  const pan = usePanGesture({
    enabled: isTop,
    // A clear sideways move: up and down scrolls what the card says.
    activeOffsetX: [-12, 12],
    failOffsetY: [-14, 14],
    onUpdate: (event) => {
      const allowed = event.translationX > 0 ? canRight : canLeft;
      const next = allowed
        ? event.translationX
        : event.translationX * RESISTANCE;
      x.set(next);
      progress.set(Math.min(1, Math.abs(next) / commitAt));
      const passed = allowed && Math.abs(next) >= commitAt;
      if (passed !== armed.get()) {
        armed.set(passed);
        scheduleOnRN(haptics.select);
      }
    },
    onDeactivate: (event) => {
      const side = x.get() > 0 ? "right" : "left";
      const allowed = side === "right" ? canRight : canLeft;
      const landing = x.get() + event.velocityX * GLIDE;
      // A flick back towards the middle takes the answer back, however far the card is.
      const commits =
        allowed &&
        Math.sign(landing) === Math.sign(x.get()) &&
        Math.abs(landing) >= commitAt;
      armed.set(false);
      if (!commits) {
        x.set(withSpring(0, { ...settle, velocity: event.velocityX }));
        progress.set(withTiming(0, { duration: 180 }));
        return;
      }
      progress.set(withTiming(1, { duration: 140 }));
      x.set(
        withTiming(
          Math.sign(x.get()) * width * 1.3,
          { duration: reducedMotion ? 0 : 190 },
          (finished) => {
            if (finished) {
              scheduleOnRN(onSwipe, side);
            }
          }
        )
      );
    },
  });

  const style = useAnimatedStyle(() => {
    if (isTop) {
      return {
        transform: [
          { translateX: x.get() },
          { translateY: 0 },
          {
            rotate: reducedMotion
              ? "0deg"
              : `${interpolate(x.get(), [-width, width], [-TILT_DEGREES, TILT_DEGREES])}deg`,
          },
          { scale: 1 },
        ],
      };
    }
    const place = depth - progress.get();
    return {
      transform: [
        { translateX: 0 },
        { translateY: place * BEHIND_DROP },
        { rotate: "0deg" },
        { scale: 1 - place * BEHIND_SCALE },
      ],
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        // From the bottom edge, so the cards behind show under this one.
        className={cn("absolute inset-0 origin-bottom", LAYER[depth])}
        style={style}
        accessibilityElementsHidden={!isTop}
        importantForAccessibility={isTop ? "auto" : "no-hide-descendants"}
      >
        <View className="border-edge bg-surface flex-1 overflow-hidden rounded-4xl border">
          {children}
        </View>
        {right ? (
          <Stamp side="right" x={x} commitAt={commitAt}>
            {right}
          </Stamp>
        ) : null}
        {left ? (
          <Stamp side="left" x={x} commitAt={commitAt}>
            {left}
          </Stamp>
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
};
