import type { ChartBlock as ChartBlockData } from "@rebots/db/inbox-types";
import { cn } from "heroui-native/utils";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { ChartPlot, SERIES_CLASS } from "./chart-plot";
import { DataTable } from "./data-table";
import { Later } from "./later";
import { describeChart } from "./plot";

const PLOT_HEIGHT = 216;

/** A chart with its caption above and its numbers below, on demand. */
export const ChartBlock = ({
  block,
  onOpen,
}: {
  block: ChartBlockData;
  onOpen: (() => void) | undefined;
}) => {
  const [isDataShown, setIsDataShown] = useState(false);
  return (
    <View className="gap-2">
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={describeChart(block)}
        className="gap-2"
      >
        <View className="flex-row flex-wrap items-baseline gap-x-2">
          <Text className="text-foreground text-base font-medium">
            {block.title}
          </Text>
          <Text className="text-muted text-sm font-normal">
            {block.better === "lower"
              ? `${block.unit} · lower is better`
              : block.unit}
          </Text>
        </View>
        {block.series.length > 1 ? (
          <View className="flex-row flex-wrap gap-x-4 gap-y-1">
            {block.series.map(({ name }, series) => (
              <View key={name} className="flex-row items-center gap-1.5">
                <View
                  className={cn("size-2 rounded-full", SERIES_CLASS[series])}
                />
                <Text className="text-muted shrink text-sm font-normal">
                  {name}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
        <Later height={PLOT_HEIGHT}>
          <ChartPlot
            block={block}
            height={PLOT_HEIGHT}
            isDraggable={onOpen === undefined}
          />
        </Later>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isDataShown }}
        hitSlop={{ top: 6, bottom: 6, right: 24 }}
        className="min-h-8 justify-center self-start active:opacity-60"
        onPress={() => setIsDataShown((isShown) => !isShown)}
      >
        <Text className="text-muted text-sm font-medium">
          {isDataShown ? "Hide data" : "Show data"}
        </Text>
      </Pressable>
      {isDataShown ? (
        <DataTable
          label={`${block.title}, data`}
          onOpen={onOpen}
          columns={["", ...block.series.map(({ name }) => name)]}
          rows={block.x.map((label, point) => [
            label,
            ...block.series.map(({ values }) => values[point] ?? null),
          ])}
        />
      ) : null}
    </View>
  );
};
