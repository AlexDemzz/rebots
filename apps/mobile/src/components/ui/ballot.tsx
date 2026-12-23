import { cn } from "heroui-native/utils";
import { Children } from "react";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

/** Every answer to one question, as a single framed list. */
export const Ballot = ({ children }: { children: ReactNode }) => (
  <View className="border-hairline bg-default/35 dark:bg-default/45 overflow-hidden rounded-4xl border">
    {Children.toArray(children).map((child, index) => (
      // The answers of a question never move.
      <View key={index} className={cn(index > 0 && "border-hairline border-t")}>
        {child}
      </View>
    ))}
  </View>
);

type ChoiceVariant = "default" | "suggested" | "danger";

/** One answer. The key of the suggested one is the only yellow thing in the list. */
export const BallotChoice = ({
  answerKey,
  label,
  hint,
  variant = "default",
  isDisabled = false,
  onPress,
}: {
  answerKey: string;
  label: string;
  /** What stands at the end of the row, such as the deadline that will pick it. */
  hint?: ReactNode;
  variant?: ChoiceVariant;
  isDisabled?: boolean;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    disabled={isDisabled}
    onPress={onPress}
    className={cn(
      "disabled:element-disabled active:bg-pressed min-h-12 flex-row items-center gap-3 px-3 py-2",
      variant === "suggested" && "bg-default/60",
      variant === "danger" && "active:bg-danger-fill"
    )}
  >
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className={cn(
        "bg-key h-6 min-w-6 items-center justify-center rounded-lg px-1",
        variant === "suggested" && "bg-brand"
      )}
    >
      <Text
        className={cn(
          "text-muted text-xs font-medium",
          variant === "suggested" && "text-ink font-semibold"
        )}
      >
        {answerKey}
      </Text>
    </View>
    <Text
      className={cn(
        "text-foreground flex-1 text-base font-normal",
        variant === "suggested" && "font-medium",
        variant === "danger" && "text-danger"
      )}
    >
      {label}
    </Text>
    {hint}
  </Pressable>
);
