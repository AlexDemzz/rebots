import { cn } from "heroui-native/utils";
import type { ReactNode } from "react";
import { useWindowDimensions, View } from "react-native";
import { usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { haptics } from "@/lib/haptics";

/** The widest a card gets, on a tablet: max-w-160 on the inbox's screen. */
const WIDEST = 640;
/** Part of the width a card must cross, counting where its speed would take it. */
const COMMIT_AT = 0.36;
/** How long a flick keeps going, in seconds of its own speed. */
const GLIDE = 0.12;
/** The most a card gives on a side that means nothing, in points. */
const GIVE = 48;
/** The most a card is lifted: the page's title is above it, and cuts what goes under. */
const RISE = 12;
const TILT_DEGREES = 7;
/** Below this part of the screen, the finger holds the card by its bottom. */
const HELD_LOW = 0.6;
const BEHIND_SCALE = 0.05;
const BEHIND_DROP = 11;
/** Off the screen, tilted corners included. */
const GONE = 1.25;

const LAYER = ["z-30", "z-20", "z-10"];

export type SwipeSide = "left" | "right";

/** Back in place. It bounces a little, because a finger threw it. */
const SETTLE = { duration: 320, dampingRatio: 0.8 };
/** Out of the screen, at the speed it was let go. */
const LEAVE = { duration: 300, dampingRatio: 1, overshootClamping: true };
/** Moved by a button or an undo: nothing threw it, so nothing bounces. */
const RETURN = { duration: 360, dampingRatio: 1 };
const REDUCED = { duration: 120 };

/** Gives way less and less, like the end of a list: there is nothing on that side. */
const rubberBand = (distance: number) => {
  "worklet";
  const pull = Math.abs(distance);
  return Math.sign(distance) * GIVE * (1 - 1 / (pull / (GIVE * 2) + 1));
};

/** Follows the finger down, and resists on the way up. */
const lifted = (y: number) => {
  "worklet";
  return y < 0 ? RISE * (1 / (1 - y / RISE) - 1) : y;
};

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

const signOf = (side: SwipeSide) => (side === "right" ? 1 : -1);

/** What moves on the pile: one card, which all the others read to know how far it is. */
export const usePile = () => {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const id = useSharedValue<string | null>(null);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  /** Which way it leans: 1 when held by its top, -1 when held by its bottom. */
  const lean = useSharedValue(1);
  const leaving = useSharedValue<SwipeSide | null>(null);
  const gone = width * GONE;

  const place = (cardId: string, at: number) => {
    id.set(cardId);
    x.set(at);
    y.set(0);
    lean.set(1);
  };
  return {
    id,
    x,
    y,
    lean,
    leaving,
    /** Sends a card out for a button: the same way out as a swipe. */
    send: (cardId: string, side: SwipeSide) => {
      place(cardId, 0);
      leaving.set(side);
      const target = signOf(side) * gone;
      x.set(
        reducedMotion ? withTiming(target, REDUCED) : withSpring(target, LEAVE)
      );
    },
    /** Brings a card back from the side it left by. Called before it is on the pile again. */
    bringBack: (cardId: string, side: SwipeSide) => {
      leaving.set(null);
      place(cardId, signOf(side) * gone);
      x.set(
        reducedMotion
          ? withTiming(0, REDUCED)
          : withDelay(40, withSpring(0, RETURN))
      );
    },
  };
};

export type Pile = ReturnType<typeof usePile>;

/** How far a card must go to count. */
export const useCommitDistance = () =>
  Math.min(useWindowDimensions().width, WIDEST) * COMMIT_AT;

/**
 * The pile's gesture. While the finger is down the card is the finger; when it lifts, a spring goes
 * on from that speed. It covers the answers under the card too: a swipe that starts on one of them
 * must move the card, not press the answer.
 */
export const useSwipeGesture = ({
  pile: { id, x, y, lean, leaving },
  topId,
  canRight,
  canLeft,
  onGrab,
  onLeave,
}: {
  pile: Pile;
  topId: string | undefined;
  canRight: boolean;
  canLeft: boolean;
  onGrab: () => void;
  /** The card is out of sight. Until then it can be caught again, and nothing is answered. */
  onLeave: (side: SwipeSide) => void;
}) => {
  const { width, height } = useWindowDimensions();
  const commitAt = useCommitDistance();
  const reducedMotion = useReducedMotion();
  const from = useSharedValue({ x: 0, y: 0 });
  const isArmed = useSharedValue(false);

  useAnimatedReaction(
    () => leaving.get() !== null && Math.abs(x.get()) >= width,
    (isOut, wasOut) => {
      const side = leaving.get();
      if (isOut && !wasOut && side) {
        leaving.set(null);
        scheduleOnRN(onLeave, side);
      }
    }
  );

  return usePanGesture({
    enabled: topId !== undefined,
    // A clear sideways move: up and down scrolls what the card says.
    activeOffsetX: [-10, 10],
    failOffsetY: [-14, 14],
    onActivate: (event) => {
      const isCaught = id.get() === topId;
      // Taken where it is, even in flight, and from here: not from where the finger first landed.
      from.set({
        x: (isCaught ? x.get() : 0) - event.translationX,
        y: (isCaught ? y.get() : 0) - event.translationY,
      });
      if (!isCaught) {
        x.set(0);
        y.set(0);
        id.set(topId ?? null);
      }
      if (x.get() === 0) {
        lean.set(event.absoluteY > height * HELD_LOW ? -1 : 1);
      }
      leaving.set(null);
      scheduleOnRN(onGrab);
    },
    onUpdate: (event) => {
      const next = from.get().x + event.translationX;
      const isAllowed = next > 0 ? canRight : canLeft;
      x.set(isAllowed ? next : rubberBand(next));
      y.set(from.get().y + event.translationY);
      const passes = isAllowed && Math.abs(next) >= commitAt;
      if (passes !== isArmed.get()) {
        isArmed.set(passes);
        scheduleOnRN(haptics.select);
      }
    },
    onDeactivate: (event) => {
      const at = x.get();
      const side = at > 0 ? "right" : "left";
      const landing = at + event.velocityX * GLIDE;
      // Far enough or fast enough. A flick back to the middle takes it back, however far it is.
      const commits =
        !event.canceled &&
        (side === "right" ? canRight : canLeft) &&
        Math.sign(landing) === Math.sign(at) &&
        Math.abs(landing) >= commitAt;
      const target = commits ? Math.sign(at) * width * GONE : 0;
      const spring = commits ? LEAVE : SETTLE;
      isArmed.set(false);
      leaving.set(commits ? side : null);
      x.set(
        reducedMotion
          ? withTiming(target, REDUCED)
          : withSpring(target, { ...spring, velocity: event.velocityX })
      );
      if (!commits) {
        y.set(
          reducedMotion
            ? withTiming(0, REDUCED)
            : withSpring(0, { ...SETTLE, velocity: event.velocityY })
        );
      }
    },
  });
};

/** One card of the pile. The top one is the finger's; the ones behind come forward as it goes. */
export const SwipeCard = ({
  id,
  topId,
  depth,
  pile,
  right,
  left,
  children,
}: {
  id: string;
  topId: string;
  /** 0 for the top card. */
  depth: number;
  pile: Pile;
  right: ReactNode | null;
  left: ReactNode | null;
  children: ReactNode;
}) => {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const commitAt = useCommitDistance();
  const isTop = depth === 0;

  // A card that has just come to the top is not the one that left: it stands still.
  const x = useDerivedValue(() => (pile.id.get() === id ? pile.x.get() : 0));
  const style = useAnimatedStyle(() => {
    const isMoving = pile.id.get() === topId;
    const out = isMoving ? Math.min(1, Math.abs(pile.x.get()) / commitAt) : 0;
    const place = isTop ? 0 : depth - out;
    const tilt = reducedMotion
      ? 0
      : interpolate(x.get(), [-width, width], [-TILT_DEGREES, TILT_DEGREES]) *
        pile.lean.get();
    return {
      transform: [
        { translateX: x.get() },
        {
          translateY:
            place * BEHIND_DROP +
            (pile.id.get() === id ? lifted(pile.y.get()) : 0),
        },
        { rotate: `${tilt}deg` },
        { scale: 1 - place * BEHIND_SCALE },
      ],
    };
  });

  return (
    <Animated.View
      // From the bottom edge, so the cards behind show under this one.
      className={cn("absolute inset-0 origin-bottom", LAYER[depth])}
      style={style}
      accessibilityElementsHidden={!isTop}
      importantForAccessibility={isTop ? "auto" : "no-hide-descendants"}
    >
      {/* The space at the bottom is what shows of a card behind: no text runs through it. */}
      <View className="border-edge bg-surface flex-1 overflow-hidden rounded-4xl border pb-6">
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
  );
};
