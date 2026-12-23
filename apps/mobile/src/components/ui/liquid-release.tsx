import { MARK_PATH } from "@rebots/client/mark-path";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useCSSVariable } from "uniwind";

// The brand's one motion, as in the web's liquid-release.tsx: the bridge between the two drops
// stretches, pinches and lets go. Distances are in the mark's 32 grid.
const GRID = 32;
const REST = 9.3;
const STRETCH = 1.12;
const APART = 12.6;
const DROP = 5.5;
const STRETCH_MS = 120;
const IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
const OUT = Easing.bezier(0.23, 1, 0.32, 1);

/** The liquid colon, whose drops let go once as it appears. */
export const LiquidRelease = ({ size }: { size: number }) => {
  const color = String(useCSSVariable("--color-foreground"));
  const reducedMotion = useReducedMotion();
  const stretch = useSharedValue(reducedMotion ? 1 : 0);
  const release = useSharedValue(reducedMotion ? 1 : 0);
  const unit = size / GRID;

  useEffect(() => {
    stretch.set(withTiming(1, { duration: STRETCH_MS, easing: IN_OUT }));
    release.set(
      withDelay(STRETCH_MS, withTiming(1, { duration: 180, easing: OUT }))
    );
  }, [stretch, release]);

  const joined = useAnimatedStyle(() => ({
    opacity: release.get() > 0.5 ? 0 : 1,
    transform: [
      { scaleX: 1 - release.get() * 0.85 },
      { scaleY: 1 + stretch.get() * (STRETCH - 1) },
    ],
  }));
  const from = REST * STRETCH;
  const top = useAnimatedStyle(() => ({
    opacity: release.get() > 0 ? 1 : 0,
    transform: [
      { translateY: -(from + release.get() * (APART - from)) * unit },
    ],
  }));
  const bottom = useAnimatedStyle(() => ({
    opacity: release.get() > 0 ? 1 : 0,
    transform: [{ translateY: (from + release.get() * (APART - from)) * unit }],
  }));
  const drop = {
    position: "absolute",
    width: DROP * 2 * unit,
    height: DROP * 2 * unit,
    borderRadius: DROP * unit,
    backgroundColor: color,
  } as const;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="items-center justify-center"
      style={{ width: size, height: size * 1.2 }}
    >
      <Animated.View style={joined}>
        <Svg width={size} height={size} viewBox={`0 0 ${GRID} ${GRID}`}>
          <Path d={MARK_PATH} fill={color} />
        </Svg>
      </Animated.View>
      <Animated.View style={[drop, top]} />
      <Animated.View style={[drop, bottom]} />
    </View>
  );
};
