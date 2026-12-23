import { cn } from "heroui-native/utils";
import { Text, View } from "react-native";

const ANSWER = {
  primary: {
    frame: "border-brand-edge bg-brand",
    text: "text-brand-foreground",
  },
  danger: { frame: "border-danger bg-surface", text: "text-danger" },
  default: { frame: "border-foreground bg-surface", text: "text-foreground" },
} as const;

/** Pressed on the card while it leaves, so the owner reads the answer before letting go. */
export const AnswerStamp = ({
  label,
  style,
}: {
  label: string;
  style: keyof typeof ANSWER;
}) => (
  <View
    className={cn(
      "max-w-60 -rotate-6 rounded-2xl border-2 px-4 py-2",
      ANSWER[style].frame
    )}
  >
    <Text
      numberOfLines={2}
      maxFontSizeMultiplier={1.4}
      className={cn("text-xl font-semibold", ANSWER[style].text)}
    >
      {label}
    </Text>
  </View>
);

export const SnoozeStamp = ({ label }: { label: string }) => (
  <View className="border-edge bg-raised max-w-60 rotate-6 rounded-2xl border-2 px-4 py-2">
    <Text
      maxFontSizeMultiplier={1.4}
      className="text-muted text-sm font-normal"
    >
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
