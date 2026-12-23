import { Text, View } from "react-native";

/** Pressed on the card while it leaves, so the owner reads the answer before letting go. */
export const AnswerStamp = ({ label }: { label: string }) => (
  <View className="border-brand-edge bg-brand max-w-60 -rotate-6 rounded-2xl border-2 px-4 py-2">
    <Text
      numberOfLines={2}
      maxFontSizeMultiplier={1.4}
      className="text-brand-foreground text-xl font-semibold"
    >
      {label}
    </Text>
  </View>
);

export const SnoozeStamp = ({ label }: { label: string }) => (
  <View className="border-edge bg-raised max-w-60 rotate-6 rounded-2xl border-2 px-4 py-2">
    <Text maxFontSizeMultiplier={1.4} className="text-muted text-sm">
      Snooze
    </Text>
    <Text
      numberOfLines={2}
      maxFontSizeMultiplier={1.4}
      className="text-foreground text-xl font-semibold"
    >
      {label}
    </Text>
  </View>
);
