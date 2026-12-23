import type { TableCell } from "@rebots/db/inbox-types";
import { cn } from "heroui-native/utils";
import { useState } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { ScrollView } from "react-native-gesture-handler";

import { formatCell, layOutColumns, numericColumns } from "./columns";

const FONT_SIZE = 14;

export const DataTable = ({
  label,
  columns,
  rows,
  onOpen,
}: {
  /** Names the table for screen readers. */
  label: string;
  columns: string[];
  rows: TableCell[][];
  /** Given where the table can't scroll sideways: a table that is too wide opens with it. */
  onOpen?: () => void;
}) => {
  const { fontScale } = useWindowDimensions();
  const [available, setAvailable] = useState(0);
  const { widths, isScrollable } = layOutColumns(columns, rows, {
    available,
    fontSize: FONT_SIZE * fontScale,
  });
  const isNumeric = numericColumns(columns, rows);

  return (
    <View
      className="border-border overflow-hidden rounded-2xl border"
      onLayout={({ nativeEvent }) => setAvailable(nativeEvent.layout.width)}
    >
      <ScrollView
        horizontal
        accessibilityLabel={label}
        // A table that fits leaves a sideways drag to what holds it, such as a card.
        scrollEnabled={isScrollable && !onOpen}
        alwaysBounceHorizontal={false}
      >
        <View>
          <View className="border-border flex-row items-end border-b">
            {columns.map((column, index) => (
              <Text
                key={column}
                style={{ width: widths[index] }}
                className={cn(
                  "text-muted px-3 py-2 text-sm font-medium",
                  isNumeric[index] && "text-right"
                )}
              >
                {column}
              </Text>
            ))}
          </View>
          {rows.map((row, position) => (
            // Rows have no identity of their own and never reorder.
            <View
              key={position}
              accessible
              accessibilityLabel={columns
                .map((column, index) =>
                  [column, formatCell(row[index] ?? null)]
                    .filter(Boolean)
                    .join(" ")
                )
                .join(", ")}
              className={cn(
                "border-border flex-row",
                position < rows.length - 1 && "border-b"
              )}
            >
              {columns.map((column, index) => (
                <Text
                  key={column}
                  style={{ width: widths[index] }}
                  className={cn(
                    "text-foreground px-3 py-2 text-sm font-normal tabular-nums",
                    isNumeric[index] && "text-right"
                  )}
                >
                  {formatCell(row[index] ?? null)}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      {isScrollable && onOpen ? (
        <Pressable
          accessibilityRole="button"
          className="active:bg-pressed border-border min-h-11 justify-center border-t px-3 py-2"
          onPress={onOpen}
        >
          <Text className="text-muted text-sm font-medium">
            Open to see every column
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};
