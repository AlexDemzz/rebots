import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { Text, View } from "react-native";
import { useCSSVariable } from "uniwind";

import { Button } from "./button";

const DAY = new Intl.DateTimeFormat("en", {
  weekday: "short",
  month: "short",
  day: "numeric",
});
const TIME = new Intl.DateTimeFormat("en", {
  hour: "numeric",
  minute: "2-digit",
});

const clamp = (value: Date, min: Date, max: Date | undefined) => {
  if (value < min) {
    return min;
  }
  return max && value > max ? max : value;
};

/** Android has a dialog for the day and another for the time. */
export const DateTimeField = ({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: Date;
  min: Date;
  max: Date | undefined;
  onChange: (value: Date) => void;
}) => {
  const [open, setOpen] = useState<"date" | "time">();
  const accent = String(useCSSVariable("--color-foreground"));
  return (
    <View className="flex-row flex-wrap items-center gap-2">
      <Text className="text-foreground grow text-base">{label}</Text>
      <Button
        size="sm"
        variant="secondary"
        accessibilityLabel={`Day, ${DAY.format(value)}`}
        onPress={() => setOpen("date")}
      >
        {DAY.format(value)}
      </Button>
      <Button
        size="sm"
        variant="secondary"
        accessibilityLabel={`Time, ${TIME.format(value)}`}
        onPress={() => setOpen("time")}
      >
        {TIME.format(value)}
      </Button>
      {open ? (
        <DateTimePicker
          key={open}
          mode={open}
          presentation="dialog"
          accentColor={accent}
          value={value}
          minimumDate={min}
          maximumDate={max}
          onDismiss={() => setOpen(undefined)}
          onValueChange={(_event, next) => {
            setOpen(undefined);
            onChange(clamp(next, min, max));
          }}
        />
      ) : null}
    </View>
  );
};
