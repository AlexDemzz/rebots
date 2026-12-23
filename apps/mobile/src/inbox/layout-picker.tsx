import { cn } from "heroui-native/utils";
import { useState } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { haptics } from "@/lib/haptics";

import { LAYOUTS, LAYOUT_NAME } from "./layout";
import type { InboxLayout } from "./layout";
import { LayoutPreview } from "./layout-preview";

const DESCRIPTION: Record<InboxLayout, string> = {
  list: "See every ask at once, and open the one you want.",
  cards: "One ask at a time. Swipe to answer it or put it off.",
};

const LARGE_TEXT = 1.35;

/** The two layouts of the inbox, each drawn as it works. */
export const LayoutPicker = ({
  selected,
  onSelect,
}: {
  selected: InboxLayout;
  onSelect: (layout: InboxLayout) => void;
}) => {
  const isStacked = useWindowDimensions().fontScale >= LARGE_TEXT;
  const [plays, setPlays] = useState<Record<InboxLayout, number>>({
    list: 0,
    cards: 0,
  });
  return (
    <View
      accessibilityRole="radiogroup"
      className={cn("gap-3", !isStacked && "flex-row")}
    >
      {LAYOUTS.map((layout, index) => {
        const isSelected = layout === selected;
        return (
          <Pressable
            key={layout}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={`${LAYOUT_NAME[layout]}. ${DESCRIPTION[layout]}`}
            className="flex-1 gap-3"
            onPress={() => {
              haptics.select();
              setPlays((counts) => ({
                ...counts,
                [layout]: counts[layout] + 1,
              }));
              onSelect(layout);
            }}
          >
            <View
              className={cn(
                "rounded-4xl border-2 p-0.5",
                isSelected ? "border-foreground" : "border-border"
              )}
            >
              <LayoutPreview
                layout={layout}
                plays={plays[layout]}
                delay={500 + index * 1300}
                isWide={isStacked}
              />
            </View>
            <View className="gap-1 px-1">
              <View className="flex-row items-center gap-2">
                <Text className="text-foreground flex-1 text-base font-semibold">
                  {LAYOUT_NAME[layout]}
                </Text>
                <View
                  className={cn(
                    "size-6 items-center justify-center rounded-full border",
                    isSelected
                      ? "border-brand-edge bg-brand"
                      : "border-border bg-transparent"
                  )}
                >
                  {isSelected ? (
                    <Icon name="check" size={13} color="brand-foreground" />
                  ) : null}
                </View>
              </View>
              <Text className="text-muted text-sm leading-5 font-normal">
                {DESCRIPTION[layout]}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};
