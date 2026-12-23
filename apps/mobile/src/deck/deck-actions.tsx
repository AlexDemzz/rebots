import type { ItemAction } from "@rebots/db/inbox-types";
import { View } from "react-native";

import { Button } from "@/components/ui/button";

const VARIANT = {
  primary: "default",
  danger: "destructive",
  default: "secondary",
} as const;

/** Every answer as a button too: a swipe is only the short way to two of them. */
export const DeckActions = ({
  choices,
  isDisabled,
  onChoose,
  onSnooze,
  onReply,
}: {
  choices: ItemAction[];
  isDisabled: boolean;
  onChoose: (id: string) => void;
  onSnooze: () => void;
  /** Missing when the bot takes no written answer. */
  onReply: (() => void) | undefined;
}) => (
  <View className="gap-3">
    <View className="flex-row flex-wrap gap-2.5">
      {choices.map(({ id, label, style = "default" }) => (
        <Button
          key={id}
          size="lg"
          variant={VARIANT[style]}
          className="min-w-[46%] flex-1"
          isDisabled={isDisabled}
          onPress={() => onChoose(id)}
        >
          {label}
        </Button>
      ))}
    </View>
    <View className="flex-row justify-center gap-2">
      <Button variant="ghost" onPress={onSnooze}>
        Snooze…
      </Button>
      {onReply ? (
        <Button variant="ghost" onPress={onReply}>
          Reply…
        </Button>
      ) : null}
    </View>
  </View>
);
