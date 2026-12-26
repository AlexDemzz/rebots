import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Share, Text, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";

import { Button } from "./button";

const COPIED_MS = 2000;

/** Text to take elsewhere: to paste on this phone, or to send to the computer where the agent runs. */
export const CopyBlock = ({
  label,
  name,
  value,
  isLong = false,
  help,
  isMessage = false,
}: {
  label: string;
  /** What the buttons copy and share, for a screen reader. */
  name: string;
  value: string;
  /** Cut to its first lines, with a button that shows the rest. */
  isLong?: boolean;
  help?: string;
  /** A sentence to send to someone, rather than something a machine reads. */
  isMessage?: boolean;
}) => {
  const [isCopied, setIsCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  useEffect(() => {
    if (!isCopied) {
      return;
    }
    const timer = setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  return (
    <View className="gap-1.5">
      <Text
        accessibilityRole="header"
        className="text-muted px-4 text-sm font-medium"
      >
        {label}
      </Text>
      <View className="bg-surface gap-4 rounded-4xl p-4">
        <Text
          selectable
          numberOfLines={isLong && !isExpanded ? 4 : undefined}
          className={
            isMessage
              ? "text-foreground text-base font-normal"
              : "text-foreground ios:font-[family-name:Menlo] android:font-[family-name:monospace] text-sm leading-5"
          }
        >
          {value.trimEnd()}
        </Text>
        <View className="flex-row flex-wrap gap-3">
          <Button
            size="sm"
            accessibilityLabel={isCopied ? "Copied" : `Copy ${name}`}
            onPress={async () => {
              try {
                await Clipboard.setStringAsync(value);
              } catch {
                toast.error({
                  title: "Unable to copy. Select the text and copy it.",
                });
                return;
              }
              haptics.select();
              setIsCopied(true);
              AccessibilityInfo.announceForAccessibility("Copied");
            }}
          >
            {isCopied ? "Copied" : "Copy"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            accessibilityLabel={`Share ${name}`}
            onPress={() => {
              Share.share({ message: value });
            }}
          >
            Share
          </Button>
          {isLong ? (
            <Button
              variant="ghost"
              size="sm"
              onPress={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? "Show less" : "Show more"}
            </Button>
          ) : null}
        </View>
      </View>
      {help ? (
        <Text className="text-muted px-4 text-sm leading-5 font-normal">
          {help}
        </Text>
      ) : null}
    </View>
  );
};
