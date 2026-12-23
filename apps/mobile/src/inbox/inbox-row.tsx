import { Link } from "expo-router";
import { cn } from "heroui-native/utils";
import { memo } from "react";
import { Pressable, Text, View } from "react-native";

import { SourceTile } from "@/components/ui/source-tile";
import { TONE_CLASS } from "@/theme/tones";

import { isSameRow } from "./row-data";
import type { RowData } from "./row-data";

const RowContent = ({ row }: { row: RowData }) => (
  <>
    <View className="pt-0.5">
      <SourceTile source={row.source} isUnread={row.isUnread} />
    </View>
    <View className="flex-1 gap-0.5">
      <View className="flex-row items-baseline gap-3">
        <Text
          numberOfLines={2}
          className={cn(
            "flex-1 text-base leading-5.5",
            row.isUnread
              ? "text-foreground font-medium"
              : "text-foreground/80 font-normal"
          )}
        >
          {row.title}
        </Text>
        <Text className="text-muted text-sm font-normal tabular-nums">
          {row.age}
        </Text>
      </View>
      <View className="flex-row items-baseline gap-3">
        <View className="flex-1 flex-row gap-2">
          <Text
            numberOfLines={1}
            className="text-foreground/80 shrink text-sm font-normal"
          >
            {row.bot}
          </Text>
          {row.kind ? (
            <Text className="text-muted text-sm font-normal">{row.kind}</Text>
          ) : null}
        </View>
        {row.due ? (
          <Text
            className={cn(
              "text-sm font-normal tabular-nums",
              TONE_CLASS[row.due.tone]
            )}
          >
            {row.due.text}
          </Text>
        ) : null}
      </View>
      {row.outcome ? (
        <Text
          numberOfLines={1}
          className={cn("text-sm font-normal", TONE_CLASS[row.outcome.tone])}
        >
          {row.outcome.text}
        </Text>
      ) : null}
    </View>
  </>
);

const labelOf = (row: RowData) =>
  [
    row.isUnread ? "Unread" : null,
    row.title,
    `${row.bot} via ${row.source.name}`,
    row.kind,
    row.due?.text,
    row.outcome?.text,
    row.age,
  ]
    .filter(Boolean)
    .join(", ");

const isIos = process.env.EXPO_OS === "ios";

const Row = ({
  row,
  onSnooze,
  onDismiss,
  onMore,
}: {
  row: RowData;
  onSnooze: (id: string) => void;
  onDismiss: (id: string) => void;
  onMore: (row: RowData) => void;
}) => {
  const press = (
    <Pressable
      accessibilityLabel={labelOf(row)}
      accessibilityRole="button"
      className="active:bg-pressed min-h-16 flex-row gap-3 px-4 py-2.5"
      onLongPress={isIos || !row.isOpen ? undefined : () => onMore(row)}
    >
      <RowContent row={row} />
    </Pressable>
  );
  const href = {
    pathname: "/item/[id]",
    params: { id: row.id },
  } as const;
  if (!isIos || !row.isOpen) {
    return (
      <Link href={href} asChild>
        {press}
      </Link>
    );
  }
  return (
    <Link href={href} asChild>
      <Link.Trigger>{press}</Link.Trigger>
      <Link.Menu>
        <Link.MenuAction icon="moon.zzz" onPress={() => onSnooze(row.id)}>
          Snooze
        </Link.MenuAction>
        <Link.MenuAction icon="xmark" onPress={() => onDismiss(row.id)}>
          Dismiss
        </Link.MenuAction>
      </Link.Menu>
    </Link>
  );
};

/** A row of the list. A long press shows the system's menu on iOS, and the app's sheet on Android. */
export const InboxRow = memo(
  Row,
  (previous, next) =>
    isSameRow(previous.row, next.row) &&
    previous.onSnooze === next.onSnooze &&
    previous.onDismiss === next.onDismiss &&
    previous.onMore === next.onMore
);
