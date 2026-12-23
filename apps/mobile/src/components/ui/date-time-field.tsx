import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { Text, View } from "react-native";

/**
 * A day and a time, on the system's wheels. Not its compact picker: the tap that closes that one's
 * popover also presses what lies under it (React Native #58983).
 */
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
}) => (
  <View>
    <Text className="text-foreground text-base">{label}</Text>
    <View className="w-full max-w-80 self-center">
      <DateTimePicker
        mode="datetime"
        display="spinner"
        // Like every other time the app writes.
        locale="en_US"
        value={value}
        minimumDate={min}
        maximumDate={max}
        onValueChange={(_event, next) => onChange(next)}
      />
    </View>
  </View>
);
