import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { cn } from "heroui-native/utils";
import { useEffect, useState } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";

import { answerConsent } from "@/analytics/consent";
import { COPY, PURPOSES, QUESTIONS } from "@/analytics/purposes";
import type { Purpose } from "@/analytics/purposes";
import { Button } from "@/components/ui/button";
import { SheetChrome } from "@/components/ui/sheet-chrome";
import { API_URL } from "@/lib/env";

const isIos = process.env.EXPO_OS === "ios";
/** Long enough to see the last answer taken. */
const CLOSE_MS = 350;
/** From this size of text, half the width breaks the words of an answer. */
const LARGE_TEXT = 1.35;

type Picks = Partial<Record<Purpose, boolean>>;

const Question = ({
  purpose,
  picked,
  onPick,
}: {
  purpose: Purpose;
  picked: boolean | undefined;
  onPick: (isAllowed: boolean) => void;
}) => {
  const { title, body } = QUESTIONS[purpose];
  const isStacked = useWindowDimensions().fontScale >= LARGE_TEXT;
  return (
    <View className="gap-3">
      <View className="gap-1">
        <Text
          accessibilityRole="header"
          className="text-foreground text-base font-semibold"
        >
          {title}
        </Text>
        <Text className="text-muted text-base font-normal">{body}</Text>
      </View>
      {/* The same size and the same look: neither answer is the expected one. */}
      <View className={cn("gap-3", !isStacked && "flex-row")}>
        {[false, true].map((isAllowed) => {
          const label = isAllowed ? COPY.allow : COPY.refuse;
          return (
            <Button
              key={label}
              size="lg"
              variant="secondary"
              className={isStacked ? undefined : "flex-1"}
              isPicked={picked === isAllowed}
              accessibilityLabel={`${label}, ${title}`}
              onPress={() => onPick(isAllowed)}
            >
              {label}
            </Button>
          );
        })}
      </View>
    </View>
  );
};

/** Asked once, after the layout is chosen, and again after six months. Settings has it from then on. */
const HelpImproveScreen = () => {
  const router = useRouter();
  const [picks, setPicks] = useState<Picks>({});
  const [height, setHeight] = useState({ page: 0, content: 0 });
  const isDone = PURPOSES.every((purpose) => picks[purpose] !== undefined);

  useEffect(() => {
    if (!isDone) {
      return;
    }
    const closing = setTimeout(() => router.back(), CLOSE_MS);
    return () => clearTimeout(closing);
  }, [isDone, router]);

  return (
    <ScrollView
      alwaysBounceVertical={false}
      // On Android a scroll view keeps every drag, even with nothing to scroll. The sheet needs them.
      nestedScrollEnabled={isIos || height.content > height.page + 1}
      onLayout={({ nativeEvent }) => {
        const { height: page } = nativeEvent.layout;
        setHeight((last) => ({ ...last, page }));
      }}
      onContentSizeChange={(_width, content) =>
        setHeight((last) => ({ ...last, content }))
      }
      contentContainerClassName="android:pb-safe-offset-4 w-full max-w-lg gap-6 self-center px-5 pt-8 pb-4"
    >
      <SheetChrome />
      <Text
        accessibilityRole="header"
        className="text-foreground text-2xl font-semibold tracking-tight"
      >
        {COPY.title}
      </Text>
      {PURPOSES.map((purpose) => (
        <Question
          key={purpose}
          purpose={purpose}
          picked={picks[purpose]}
          onPick={(isAllowed) => {
            answerConsent(purpose, isAllowed);
            setPicks((last) => ({ ...last, [purpose]: isAllowed }));
          }}
        />
      ))}
      <Text className="text-muted text-sm leading-5 font-normal">
        {COPY.footer}{" "}
        <Text
          accessibilityRole="link"
          className="text-foreground underline"
          onPress={() => {
            void WebBrowser.openBrowserAsync(`${API_URL}/privacy#apps`);
          }}
        >
          {COPY.more}
        </Text>
      </Text>
    </ScrollView>
  );
};

export default HelpImproveScreen;
