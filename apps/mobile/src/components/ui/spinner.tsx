import { ActivityIndicator } from "react-native";
import { useCSSVariable } from "uniwind";

/** The system's spinner. Android's comes in the teal of its old themes. */
export const Spinner = () => {
  const muted = String(useCSSVariable("--color-muted"));
  return (
    <ActivityIndicator
      color={process.env.EXPO_OS === "android" ? muted : undefined}
    />
  );
};
