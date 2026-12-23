import {
  DatePickerDialog,
  Host,
  TimePickerDialog,
} from "@expo/ui/jetpack-compose";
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

/** Material counts in days of UTC. */
const toUtcDay = (value: Date) =>
  new Date(
    Date.UTC(value.getFullYear(), value.getMonth(), value.getDate())
  ).toISOString();

const withDay = (value: Date, utcDay: Date) => {
  const next = new Date(value);
  next.setFullYear(
    utcDay.getUTCFullYear(),
    utcDay.getUTCMonth(),
    utcDay.getUTCDate()
  );
  return next;
};

/** Every color of both dialogs: with an accent alone, the rest comes from the phone's wallpaper. */
const usePickerColors = () => {
  const [surface, foreground, muted, fill, accent, onAccent, border] =
    useCSSVariable([
      "--color-surface",
      "--color-foreground",
      "--color-muted",
      "--color-default",
      "--color-accent",
      "--color-accent-foreground",
      "--color-edge",
    ]).map(String);
  return {
    foreground,
    elements: {
      containerColor: surface,
      titleContentColor: muted,
      headlineContentColor: foreground,
      weekdayContentColor: muted,
      subheadContentColor: foreground,
      navigationContentColor: foreground,
      yearContentColor: foreground,
      currentYearContentColor: foreground,
      selectedYearContainerColor: accent,
      selectedYearContentColor: onAccent,
      dayContentColor: foreground,
      selectedDayContainerColor: accent,
      selectedDayContentColor: onAccent,
      todayContentColor: foreground,
      todayDateBorderColor: foreground,
      dividerColor: border,
      clockDialColor: fill,
      clockDialContentColor: foreground,
      clockDialSelectedContentColor: onAccent,
      selectorColor: accent,
      periodSelectorBorderColor: border,
      periodSelectorContainerColor: surface,
      periodSelectorContentColor: muted,
      periodSelectorSelectedContainerColor: fill,
      periodSelectorSelectedContentColor: foreground,
      timeSelectorContainerColor: fill,
      timeSelectorContentColor: foreground,
      timeSelectorSelectedContainerColor: accent,
      timeSelectorSelectedContentColor: onAccent,
    },
  };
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
  const colors = usePickerColors();
  const dialog = {
    color: colors.foreground,
    elementColors: colors.elements,
    onDismissRequest: () => setOpen(undefined),
  };
  const pick = (next: Date) => {
    setOpen(undefined);
    onChange(clamp(next, min, max));
  };
  return (
    <View className="flex-row flex-wrap items-center gap-2">
      <Text className="text-foreground grow text-base font-normal">
        {label}
      </Text>
      <View className="flex-row gap-2">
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
      </View>
      {open ? (
        <Host>
          {open === "date" ? (
            <DatePickerDialog
              {...dialog}
              initialDate={toUtcDay(value)}
              selectableDates={{ start: min, end: max }}
              onDateSelected={(day) => pick(withDay(value, day))}
            />
          ) : (
            <TimePickerDialog
              {...dialog}
              showVariantToggle
              initialDate={value.toISOString()}
              onDateSelected={pick}
            />
          )}
        </Host>
      ) : null}
    </View>
  );
};
