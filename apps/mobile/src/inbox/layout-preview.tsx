import type { SourceLogo } from "@rebots/db/inbox-types";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";

import { SourceTile } from "@/components/ui/source-tile";

import type { InboxLayout } from "./layout";

const DURATION = 1900;
const ROW_HEIGHT = 41;
const PAUSE = Easing.linear;

const ASKS = [
  { question: "Book the 7:42 train?", bot: "travel", logo: "openai" },
  { question: "Merge the update?", bot: "release", logo: "claude" },
  { question: "Send the offer?", bot: "sales", logo: "grok" },
  { question: "Pause the ads?", bot: "marketing", logo: "openbot" },
  { question: "Answer the review?", bot: "support", logo: "openclaw" },
  { question: "Renew the domain?", bot: "ops", logo: "muse" },
] as const satisfies { question: string; bot: string; logo: SourceLogo }[];

type Ask = (typeof ASKS)[number];

/** Text of the drawing: it stands for the app at a small size, so it doesn't grow with the system's. */
const Tiny = ({ children, isBot }: { children: string; isBot?: boolean }) => (
  <Text
    allowFontScaling={false}
    numberOfLines={1}
    className={
      isBot
        ? "text-muted text-2xs font-normal"
        : "text-foreground text-tiny font-medium"
    }
  >
    {children}
  </Text>
);

const Row = ({ ask }: { ask: Ask }) => (
  <View className="flex-row items-center gap-2 px-2.5 py-1.5">
    <SourceTile
      source={{ name: ask.bot, logo: ask.logo }}
      size="sm"
      unread="ask"
    />
    <View className="flex-1">
      <Tiny>{ask.question}</Tiny>
      <Tiny isBot>{ask.bot}</Tiny>
    </View>
  </View>
);

/** The first ask is picked and leaves, and the others move up. */
const ListPreview = ({ time }: { time: SharedValue<number> }) => {
  const picked = useAnimatedStyle(() => ({
    opacity: interpolate(
      time.get(),
      [0.15, 0.3, 0.55, 0.65],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    ),
  }));
  const first = useAnimatedStyle(() => ({
    opacity: interpolate(time.get(), [0.55, 0.65], [1, 0], Extrapolation.CLAMP),
  }));
  const rest = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(time.get(), [0.62, 0.82], [0, -ROW_HEIGHT], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      },
    ],
  }));
  const [top, ...others] = ASKS;
  return (
    <View className="pt-2">
      <Animated.View style={first}>
        <Animated.View
          className="bg-default absolute inset-x-1 inset-y-0 rounded-xl"
          style={picked}
        />
        <Row ask={top} />
      </Animated.View>
      <Animated.View style={rest}>
        {others.map((ask) => (
          <Row key={ask.bot} ask={ask} />
        ))}
      </Animated.View>
    </View>
  );
};

const Card = ({ ask, children }: { ask: Ask; children?: ReactNode }) => (
  <View className="border-edge bg-surface flex-1 gap-2 rounded-2xl border p-2.5">
    <SourceTile source={{ name: ask.bot, logo: ask.logo }} size="sm" />
    <Text
      allowFontScaling={false}
      numberOfLines={3}
      className="text-foreground text-sm leading-4.5 font-medium"
    >
      {ask.question}
    </Text>
    {children}
  </View>
);

const Stamp = () => (
  <View className="border-brand-edge bg-brand -rotate-6 rounded-xl border-2 px-2.5 py-1">
    <Text
      allowFontScaling={false}
      className="text-brand-foreground text-sm font-semibold"
    >
      Yes
    </Text>
  </View>
);

const HELD = 30;
/** Where the card that leaves stops: past the edge of a drawing that shares the line, or has it alone. */
const GONE = { half: 220, full: 520 };
const MOST_TILT = 36;
const tiltOf = (x: number) => {
  "worklet";
  return `${Math.min(x * 0.16, MOST_TILT)}deg`;
};

/**
 * The top card gets its answer stamped and leaves, then the next one is held halfway: at rest, the
 * drawing still says that cards are swiped.
 */
const CardsPreview = ({
  time,
  isWide,
}: {
  time: SharedValue<number>;
  isWide: boolean;
}) => {
  const gone = isWide ? GONE.full : GONE.half;
  const top = useAnimatedStyle(() => {
    const x = interpolate(
      time.get(),
      [0.08, 0.3, 0.44, 0.58],
      [0, HELD, HELD + 4, gone],
      Extrapolation.CLAMP
    );
    return { transform: [{ translateX: x }, { rotate: tiltOf(x) }] };
  });
  const topStamp = useAnimatedStyle(() => ({
    opacity: interpolate(time.get(), [0.12, 0.26], [0, 1], Extrapolation.CLAMP),
  }));
  const next = useAnimatedStyle(() => {
    const behind = interpolate(
      time.get(),
      [0.08, 0.3, 0.44, 0.58],
      [1, 0.5, 0.45, 0],
      Extrapolation.CLAMP
    );
    const x = interpolate(
      time.get(),
      [0.76, 0.98],
      [0, HELD],
      Extrapolation.CLAMP
    );
    return {
      transform: [
        { translateX: x },
        { translateY: behind * 8 },
        { rotate: tiltOf(x) },
        { scale: 1 - behind * 0.06 },
      ],
    };
  });
  const nextStamp = useAnimatedStyle(() => ({
    opacity: interpolate(time.get(), [0.8, 0.94], [0, 1], Extrapolation.CLAMP),
  }));
  const [first, second, third] = ASKS;
  return (
    <View className="flex-1 px-4 pt-5 pb-8">
      <View className="flex-1">
        <View className="absolute inset-0 origin-bottom translate-y-2 scale-94">
          <Card ask={third} />
        </View>
        <Animated.View className="absolute inset-0 origin-bottom" style={next}>
          <Card ask={second} />
          <Animated.View className="absolute top-3 left-2.5" style={nextStamp}>
            <Stamp />
          </Animated.View>
        </Animated.View>
        <Animated.View className="absolute inset-0" style={top}>
          <Card ask={first} />
          <Animated.View className="absolute top-3 left-2.5" style={topStamp}>
            <Stamp />
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
};

/** A layout at a small size. It shows what it does once when it appears, and again when picked. */
export const LayoutPreview = ({
  layout,
  plays,
  delay,
  isWide,
}: {
  layout: InboxLayout;
  /** Goes up each time it should play again. */
  plays: number;
  delay: number;
  /** It has the whole width of the screen, and not half of it. */
  isWide: boolean;
}) => {
  const reducedMotion = useReducedMotion();
  // Without motion it shows its last pose.
  const time = useSharedValue(reducedMotion ? 1 : 0);
  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    time.set(0);
    time.set(
      withDelay(
        plays === 0 ? delay : 120,
        withTiming(1, { duration: DURATION, easing: PAUSE })
      )
    );
  }, [plays, delay, reducedMotion, time]);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      className={
        layout === "cards"
          ? "bg-background h-68 overflow-hidden rounded-3xl"
          : "bg-surface h-68 overflow-hidden rounded-3xl"
      }
    >
      {layout === "list" ? (
        <ListPreview time={time} />
      ) : (
        <CardsPreview time={time} isWide={isWide} />
      )}
    </View>
  );
};
