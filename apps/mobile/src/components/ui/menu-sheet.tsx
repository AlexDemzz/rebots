import { BottomSheet } from "heroui-native/bottom-sheet";
import type { BottomSheetRef } from "heroui-native/bottom-sheet";
import type { ReactNode, RefObject } from "react";
import { Pressable, ScrollView, Text } from "react-native";

import { Icon } from "./icon";

/**
 * A short menu at the bottom of the screen, for Android. The header's own menus take their colors
 * from the phone's wallpaper there, and drop the second line of their rows.
 */
export const MenuSheet = ({
  ref,
  title,
  children,
}: {
  ref: RefObject<BottomSheetRef | null>;
  title: string | undefined;
  children: ReactNode;
}) => (
  <BottomSheet ref={ref}>
    <BottomSheet.Content>
      <BottomSheet.Header className="mb-2 px-3">
        <BottomSheet.Title numberOfLines={2}>{title}</BottomSheet.Title>
      </BottomSheet.Header>
      <BottomSheet.Body>
        <ScrollView nestedScrollEnabled className="grow-0">
          {children}
        </ScrollView>
      </BottomSheet.Body>
    </BottomSheet.Content>
  </BottomSheet>
);

export const MenuSheetItem = ({
  icon,
  value,
  isSelected,
  children,
  onPress,
}: {
  icon: ReactNode;
  /** Given when the rows are one choice among several. */
  /** What it holds, at the end of the row. */
  value?: string;
  isSelected?: boolean;
  children: string;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole={isSelected === undefined ? "button" : "radio"}
    accessibilityState={
      isSelected === undefined ? undefined : { checked: isSelected }
    }
    className="active:bg-pressed min-h-13 flex-row items-center gap-4 rounded-2xl px-3 py-2"
    onPress={onPress}
  >
    {icon}
    <Text className="text-foreground flex-1 text-base font-normal">
      {children}
    </Text>
    {value ? (
      <Text className="text-muted text-sm font-normal tabular-nums">
        {value}
      </Text>
    ) : null}
    {isSelected ? <Icon name="check" size={20} /> : null}
  </Pressable>
);
