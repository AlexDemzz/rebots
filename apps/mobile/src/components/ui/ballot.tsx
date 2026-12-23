import { cn } from "heroui-native/utils";
import type { ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { Button } from "./button";
import { GrowingField } from "./growing-field";
import { Icon } from "./icon";

/** Every answer to one question, as a single framed list. */
export const Ballot = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <View
    className={cn(
      "border-hairline bg-default/35 dark:bg-default/45 overflow-hidden rounded-4xl border",
      className
    )}
  >
    {/* Each row draws the line above it. The first one lies under the frame. */}
    <View className="-mt-px shrink">{children}</View>
  </View>
);

/** The choices of a ballot that has less room than it needs. What follows them stays in view. */
export const BallotChoices = ({ children }: { children: ReactNode }) => (
  <ScrollView
    className="shrink-[1000] grow-0"
    alwaysBounceVertical={false}
    keyboardShouldPersistTaps="handled"
    nestedScrollEnabled
  >
    {children}
  </ScrollView>
);

type ChoiceVariant = "default" | "suggested" | "danger";

/** One answer. The tag of the suggested one is the only yellow thing in the list. */
export const BallotChoice = ({
  label,
  hint,
  variant = "default",
  isOutdone = false,
  isDisabled = false,
  onPress,
}: {
  label: string;
  /** What stands at the end of the row, such as the deadline that will pick it. */
  hint?: ReactNode;
  variant?: ChoiceVariant;
  /** The yellow has gone to a written reply: one main action at a time. */
  isOutdone?: boolean;
  isDisabled?: boolean;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    disabled={isDisabled}
    onPress={onPress}
    className={cn(
      "disabled:element-disabled active:bg-pressed border-hairline min-h-12 flex-row flex-wrap items-center gap-x-3 gap-y-1 border-t px-3.5 py-2.5",
      variant === "suggested" && !isOutdone && "bg-default/60",
      variant === "danger" && "active:bg-danger-fill"
    )}
  >
    <Text
      className={cn(
        "text-foreground shrink grow text-base",
        variant === "suggested" ? "font-medium" : "font-normal",
        variant === "danger" && "text-danger"
      )}
    >
      {label}
    </Text>
    {hint}
    {variant === "suggested" ? (
      <View
        className={cn(
          "bg-brand rounded-lg px-1.5 py-0.5",
          isOutdone && "bg-key"
        )}
      >
        <Text
          className={cn(
            "text-ink text-xs font-medium",
            isOutdone && "text-muted"
          )}
        >
          Suggested
        </Text>
      </View>
    ) : null}
  </Pressable>
);

/** The row for an answer in one's own words. The choices above it give up their room first. */
export const BallotReply = ({
  label,
  defaultText,
  autoFocus,
  error,
  isWritten,
  onChangeText,
  onSend,
}: {
  /** For screen readers, such as "Reply to seo". */
  label: string;
  defaultText: string;
  /** Opened to write: the keyboard comes up at once. */
  autoFocus?: boolean;
  error?: string;
  /** There is something to send. */
  isWritten: boolean;
  onChangeText: (text: string) => void;
  onSend: () => void;
}) => {
  const { fontScale } = useWindowDimensions();
  return (
    <View className="border-hairline shrink border-t px-3.5 py-1.5">
      <View className="shrink flex-row items-end gap-2.5">
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="self-start pt-2.5"
        >
          <Icon name="write" size={16 * fontScale} color="muted" />
        </View>
        <GrowingField
          label={label}
          placeholder="Reply in your own words…"
          defaultText={defaultText}
          autoFocus={autoFocus}
          className="flex-1 self-stretch"
          onChangeText={onChangeText}
        />
        {isWritten ? (
          // The ledge under the button takes 2px of the row.
          <View className="-me-1.5 pb-0.5">
            <Button size="sm" onPress={onSend}>
              Send
            </Button>
          </View>
        ) : null}
      </View>
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          className="text-danger ps-7 pb-1 text-sm font-normal"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
};
