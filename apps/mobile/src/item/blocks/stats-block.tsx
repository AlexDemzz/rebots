import type {
  StatTone,
  StatsBlock as StatsBlockData,
} from "@rebots/db/inbox-types";
import { cn } from "heroui-native/utils";
import { Text, View, useWindowDimensions } from "react-native";

const NOTE_TONE: Record<StatTone, string> = {
  good: "text-success",
  bad: "text-danger",
  neutral: "text-muted",
};

/** From this text size on, two figures no longer fit side by side. */
const LARGE_TEXT = 1.5;

export const StatsBlock = ({ block }: { block: StatsBlockData }) => {
  const { fontScale } = useWindowDimensions();
  return (
    <View className="flex-row flex-wrap gap-2">
      {block.items.map((stat) => (
        <View
          key={stat.label}
          accessible
          className={cn(
            "border-border grow gap-0.5 rounded-2xl border px-3 py-2.5",
            fontScale < LARGE_TEXT ? "basis-[45%]" : "basis-full"
          )}
        >
          <Text className="text-muted text-sm font-normal">{stat.label}</Text>
          <Text className="text-foreground text-lg font-semibold tabular-nums">
            {stat.value}
          </Text>
          {stat.note ? (
            <Text
              className={cn(
                "text-sm font-normal",
                NOTE_TONE[stat.tone ?? "neutral"]
              )}
            >
              {stat.note}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
};
