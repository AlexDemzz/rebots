import type { ChartBlock } from "@rebots/db/inbox-types";
import { cn } from "heroui-native/utils";
import { useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { useCSSVariable } from "uniwind";

import { formatNumber, layOutChart, linePath, targetLabel } from "./plot";
import type { ChartLayout, Point } from "./plot";

const FONT_SIZE = 12;
/** Past this the axis would take the room of the plot. "Show data" follows the text size all the way. */
const MAX_FONT_SCALE = 1.5;
const DOTS_UP_TO = 12;
const DOT = 9;
const NONE = -1;

const useSeriesColors = () =>
  useCSSVariable([
    "--color-chart-1",
    "--color-chart-2",
    "--color-chart-3",
    "--color-chart-4",
  ]).map(String);

export const SERIES_CLASS = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-chart-3",
  "bg-chart-4",
];

const Marks = ({
  block,
  layout,
}: {
  block: ChartBlock;
  layout: ChartLayout;
}) => {
  const colors = useSeriesColors();
  const [grid, reference] = useCSSVariable([
    "--color-border",
    "--color-muted",
  ]).map(String);
  const hasDots = block.x.length <= DOTS_UP_TO;
  return (
    <>
      {layout.ticks.map(({ text, y }) => (
        <Line
          key={text}
          x1={layout.left}
          x2={layout.right}
          y1={y}
          y2={y}
          stroke={grid}
          strokeWidth={1}
        />
      ))}
      {layout.bars.map((bar) => (
        <Rect
          key={`${bar.series} ${bar.x}`}
          x={bar.x}
          y={bar.y}
          width={bar.width}
          height={bar.height}
          rx={Math.min(2, bar.height / 2)}
          fill={colors[bar.series]}
        />
      ))}
      {block.chart === "line"
        ? layout.points.map((points, series) => {
            const { path, alone } = linePath(points);
            const dots = hasDots
              ? points.filter((point) => point !== null)
              : alone;
            return [
              <Path
                key={`line ${block.series[series]?.name}`}
                d={path}
                stroke={colors[series]}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                fill="none"
              />,
              ...dots.map(({ x, y }) => (
                <Circle
                  key={`${series} ${x}`}
                  cx={x}
                  cy={y}
                  r={3}
                  fill={colors[series]}
                />
              )),
            ];
          })
        : null}
      {layout.targetY === null ? null : (
        <Line
          x1={layout.left}
          x2={layout.right}
          y1={layout.targetY}
          y2={layout.targetY}
          stroke={reference}
          strokeWidth={1}
          strokeDasharray="4 4"
        />
      )}
    </>
  );
};

/** The dot of one series, on the reading under the finger. */
const CursorDot = ({
  points,
  series,
  index,
}: {
  points: (Point | null)[];
  series: number;
  index: SharedValue<number>;
}) => {
  const style = useAnimatedStyle(() => {
    const point = points[index.get()];
    return {
      opacity: point ? 1 : 0,
      transform: [
        { translateX: (point?.x ?? 0) - DOT / 2 },
        { translateY: (point?.y ?? 0) - DOT / 2 },
      ],
    };
  });
  return (
    <Animated.View
      style={[{ position: "absolute", width: DOT, height: DOT }, style]}
    >
      <View
        className={cn(
          "border-surface size-full rounded-full border-2",
          SERIES_CLASS[series]
        )}
      />
    </Animated.View>
  );
};

/** The values at one point, on the side of the plot the finger is not on. */
const Readout = ({
  block,
  layout,
  index,
}: {
  block: ChartBlock;
  layout: ChartLayout;
  index: number;
}) => {
  const x = layout.firstX + index * layout.step;
  const isOnLeft = x > (layout.left + layout.right) / 2;
  return (
    <View
      className={cn(
        "bg-overlay border-edge absolute top-0 max-w-[60%] gap-0.5 rounded-2xl border px-2.5 py-1.5",
        !isOnLeft && "right-0"
      )}
      style={isOnLeft ? { left: layout.left } : undefined}
    >
      <Text
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        className="text-muted text-xs font-normal"
      >
        {block.x[index]}
      </Text>
      {block.series.map(({ name, values }, series) => {
        const value = values[index] ?? null;
        return (
          <View key={name} className="flex-row items-center gap-1.5">
            <View className={cn("size-2 rounded-full", SERIES_CLASS[series])} />
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              className="text-foreground shrink text-xs font-normal"
            >
              {name}
            </Text>
            <Text
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              className="text-foreground ms-auto ps-2 text-xs font-semibold tabular-nums"
            >
              {value === null ? "–" : formatNumber(value)}
            </Text>
          </View>
        );
      })}
    </View>
  );
};

/** Follows the finger on the UI thread. React only hears about it when another reading is under it. */
const Scrubber = ({
  block,
  layout,
  isDraggable,
}: {
  block: ChartBlock;
  layout: ChartLayout;
  isDraggable: boolean;
}) => {
  const { firstX, step, bandWidth, top, bottom, points } = layout;
  const last = block.x.length - 1;
  const index = useSharedValue(NONE);
  const [shown, setShown] = useState(NONE);
  useAnimatedReaction(
    () => index.get(),
    (next, previous) => {
      if (previous !== null && next !== previous) {
        scheduleOnRN(setShown, next);
      }
    }
  );

  const follow = ({ x }: { x: number }) => {
    "worklet";
    const nearest = step === 0 ? 0 : Math.round((x - firstX) / step);
    index.set(Math.min(last, Math.max(0, nearest)));
  };
  const letGo = () => {
    "worklet";
    index.set(NONE);
  };
  // Sideways only: up and down scrolls the ask. Written out twice: the worklets plugin takes no spread.
  const drag = usePanGesture({
    enabled: isDraggable,
    activeOffsetX: [-6, 6],
    failOffsetY: [-10, 10],
    onActivate: follow,
    onUpdate: follow,
    onFinalize: letGo,
  });
  const hold = usePanGesture({
    activateAfterLongPress: 350,
    onActivate: follow,
    onUpdate: follow,
    onFinalize: letGo,
  });
  const gesture = useCompetingGestures(drag, hold);

  const isBar = block.chart === "bar";
  const width = isBar ? bandWidth : 1;
  const cursor = useAnimatedStyle(() => ({
    opacity: index.get() === NONE ? 0 : 1,
    transform: [{ translateX: firstX + index.get() * step - width / 2 }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View className="absolute inset-0">
        <Animated.View
          style={[
            { position: "absolute", left: 0, top, width, height: bottom - top },
            cursor,
          ]}
        >
          <View className={cn("size-full", isBar ? "bg-key" : "bg-muted")} />
        </Animated.View>
        {isBar
          ? null
          : points.map((line, series) => (
              <CursorDot
                key={block.series[series]?.name}
                points={line}
                series={series}
                index={index}
              />
            ))}
        {shown === NONE ? null : (
          <Readout block={block} layout={layout} index={shown} />
        )}
      </View>
    </GestureDetector>
  );
};

/** The plot of a chart block, as wide as its place. Drag or hold a finger on it to read the values. */
export const ChartPlot = ({
  block,
  height,
  isDraggable,
}: {
  block: ChartBlock;
  height: number;
  /** Off, only a finger held on it reads the values. */
  isDraggable: boolean;
}) => {
  const { fontScale } = useWindowDimensions();
  const fontSize = FONT_SIZE * Math.min(fontScale, MAX_FONT_SCALE);
  const [width, setWidth] = useState(0);
  const layout =
    width > 0 ? layOutChart(block, { width, height, fontSize }) : null;

  return (
    <View
      style={{ height }}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    >
      {layout ? (
        <>
          <Svg width={width} height={height}>
            <Marks block={block} layout={layout} />
          </Svg>
          {layout.ticks.map(({ text, y }) => (
            <Text
              key={text}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              className="text-muted absolute left-0 text-right text-xs font-normal tabular-nums"
              style={{ top: y - fontSize * 0.67, width: layout.left - 6 }}
            >
              {text}
            </Text>
          ))}
          {layout.labels.map((label) => (
            <Text
              key={label.index}
              numberOfLines={1}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              className="text-muted absolute bottom-0 text-center text-xs font-normal tabular-nums"
              style={{ left: label.left, width: label.width + 1 }}
            >
              {label.text}
            </Text>
          ))}
          {block.target && layout.targetY !== null ? (
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              className="text-muted absolute right-2 text-xs font-normal"
              style={{
                top:
                  layout.targetY - layout.top < fontSize * 1.6
                    ? layout.targetY + 2
                    : layout.targetY - fontSize * 1.5,
              }}
            >
              {targetLabel(block.target)}
            </Text>
          ) : null}
          <Scrubber block={block} layout={layout} isDraggable={isDraggable} />
        </>
      ) : null}
    </View>
  );
};
