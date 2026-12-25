import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import { Share, Text, View } from "react-native";

import { haptics } from "@/lib/haptics";

import { Button } from "./button";

const COPIED_MS = 2000;

/** Text to take elsewhere: to paste on this phone, or to send to the computer where the agent runs. */
export const CopyBlock = ({
  label,
  value,
  help,
  isMessage = false,
}: {
  label: string;
  value: string;
  help?: string;
  /** A sentence to send to someone, rather than something a machine reads. */
  isMessage?: boolean;
}) => {
  const [isCopied, setIsCopied] = useState(false);
  useEffect(() => {
    if (!isCopied) {
      return;
    }
    const timer = setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  const what = isMessage ? "message" : label;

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
          className={
            isMessage
              ? "text-foreground text-base font-normal"
              : "text-foreground ios:font-[family-name:Menlo] android:font-[family-name:monospace] text-sm leading-5"
          }
        >
          {value}
        </Text>
        <View className="flex-row flex-wrap gap-3">
          <Button
            variant={isMessage ? "default" : "secondary"}
            size="sm"
            accessibilityLabel={`Copy ${what}`}
            onPress={async () => {
              await Clipboard.setStringAsync(value);
              haptics.select();
              setIsCopied(true);
            }}
          >
            {isCopied ? "Copied" : "Copy"}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            accessibilityLabel={`Share ${what}`}
            onPress={() => {
              Share.share({ message: value });
            }}
          >
            Share
          </Button>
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
