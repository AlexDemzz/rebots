import { ListGroup } from "heroui-native/list-group";
import { cn } from "heroui-native/utils";
import type { ReactNode } from "react";
import { Text, View, useWindowDimensions } from "react-native";

import { Icon } from "./icon";

/** Rows that belong together, on a card, as in the system's settings. Its place is a `GroupedScreen`. */
export const Group = ({
  title,
  footer,
  isTinted = false,
  children,
}: {
  title?: string;
  footer?: ReactNode;
  /** On a page without cards, which is as white as this one in light. */
  isTinted?: boolean;
  children: ReactNode;
}) => (
  <View className="gap-1.5">
    {title ? (
      <Text
        accessibilityRole="header"
        className="text-muted px-4 text-sm font-medium"
      >
        {title}
      </Text>
    ) : null}
    <ListGroup
      className={cn(
        "overflow-hidden",
        isTinted && "bg-surface-secondary dark:bg-surface"
      )}
    >
      {/* Each row draws the line above it. This hides the first one. */}
      <View className="-mt-px">{children}</View>
    </ListGroup>
    {footer ? (
      <Text className="text-muted px-4 text-sm leading-5 font-normal">
        {footer}
      </Text>
    ) : null}
  </View>
);

/** Anything in a group that is not a `GroupRow`. */
export const GroupItem = ({ children }: { children: ReactNode }) => (
  <View>
    <View className="bg-border ms-4 h-px" />
    {children}
  </View>
);

const LARGE_TEXT = 1.35;

type RowTone = "default" | "muted" | "warning" | "danger";

const TONE_CLASS: Record<RowTone, string> = {
  default: "text-foreground",
  muted: "text-muted",
  warning: "text-warning",
  danger: "text-danger",
};

/** One row: what it is, what it is set to, and where it leads. Without `onPress` it only says something. */
export const GroupRow = ({
  title,
  tone = "default",
  description,
  value,
  valueTone = "muted",
  prefix,
  accessory,
  kind = "button",
  isSelected,
  isDisabled = false,
  accessibilityLabel,
  accessibilityHint,
  onPress,
}: {
  title: string;
  tone?: RowTone;
  description?: ReactNode;
  value?: string;
  valueTone?: RowTone;
  prefix?: ReactNode;
  /** `chevron` leads to a screen of the app, `open` leaves it, `check` marks the chosen row. */
  accessory?: "chevron" | "check" | "open";
  kind?: "button" | "link" | "radio";
  isSelected?: boolean;
  isDisabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  onPress?: () => void;
}) => {
  const { fontScale } = useWindowDimensions();
  const isLargeText = fontScale > LARGE_TEXT;
  return (
    <ListGroup.Item
      accessible
      accessibilityRole={onPress ? kind : undefined}
      accessibilityState={{ disabled: isDisabled, checked: isSelected }}
      // Said in full: the icon at the end would add its own name.
      accessibilityLabel={
        accessibilityLabel ??
        [title, typeof description === "string" ? description : null, value]
          .filter(Boolean)
          .join(", ")
      }
      accessibilityHint={accessibilityHint}
      disabled={isDisabled || !onPress}
      onPress={onPress}
      className={cn(
        "min-h-13.25 px-4 pt-3.25 pb-3",
        onPress && "active:bg-pressed",
        isDisabled && "opacity-50"
      )}
    >
      {prefix ? <ListGroup.ItemPrefix>{prefix}</ListGroup.ItemPrefix> : null}
      {/* A value that doesn't fit beside a title goes under it. Beside a description, only large text needs it to. */}
      <View
        className={cn(
          "flex-1 flex-row content-center items-center justify-between gap-x-3 gap-y-0.5 self-stretch",
          (!description || isLargeText) && "flex-wrap"
        )}
      >
        {/* The line above the row. It hangs from the text, so it starts there whatever stands
              before it, and runs under the accessory to the edge of the card, which cuts it. */}
        <View className="bg-border absolute start-0 -end-24 -top-3.25 h-px" />
        <View className="max-w-full shrink gap-0.5">
          <Text className={cn("text-base font-normal", TONE_CLASS[tone])}>
            {title}
          </Text>
          {typeof description === "string" ? (
            <Text className="text-muted text-sm leading-5 font-normal">
              {description}
            </Text>
          ) : (
            description
          )}
        </View>
        {value ? (
          <Text
            className={cn(
              "max-w-full text-base font-normal tabular-nums",
              TONE_CLASS[valueTone]
            )}
          >
            {value}
          </Text>
        ) : null}
      </View>
      {accessory ? (
        <Icon
          name={accessory}
          size={accessory === "check" ? 17 : 14}
          color={accessory === "check" ? "foreground" : "muted"}
        />
      ) : null}
    </ListGroup.Item>
  );
};
