import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeInUp, ReduceMotion } from "react-native-reanimated";

import icon from "@/assets/images/icon.png";
import { Button } from "@/components/ui/button";
import { SheetChrome } from "@/components/ui/sheet-chrome";
import { askForPush } from "@/push/access";

/** The screen height the sheet needs for all it holds, at the default text size. */
const ROOM_FOR_SAMPLE = 400;

/** What a notification of the app looks like, coming in from the top as the real ones do. */
const Sample = () => (
  <View
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    className="bg-background overflow-hidden rounded-4xl px-4 py-6"
  >
    <Animated.View
      entering={FadeInUp.duration(320)
        .delay(350)
        .reduceMotion(ReduceMotion.System)}
    >
      <View className="bg-surface border-edge flex-row items-center gap-3 rounded-4xl border p-3">
        <Image source={icon} className="size-10 rounded-3xl" />
        <View className="flex-1">
          <View className="flex-row items-baseline gap-2">
            <Text
              maxFontSizeMultiplier={1.3}
              className="text-foreground flex-1 text-sm font-semibold"
            >
              travel · ChatGPT
            </Text>
            <Text
              maxFontSizeMultiplier={1.3}
              className="text-muted text-xs font-normal"
            >
              now
            </Text>
          </View>
          <Text
            maxFontSizeMultiplier={1.3}
            className="text-foreground text-sm font-normal"
          >
            Book the 7:42 train?
          </Text>
        </View>
      </View>
    </Animated.View>
  </View>
);

/** Asked once, after the layout is chosen. Settings has it from then on. */
const AllowNotificationsScreen = () => {
  const router = useRouter();
  const { height, fontScale } = useWindowDimensions();
  const [isAsking, setIsAsking] = useState(false);
  return (
    <View className="bg-surface pb-safe-offset-4 w-full max-w-lg gap-6 self-center px-5 pt-8">
      <SheetChrome />
      {/* The sheet doesn't scroll: on a phone on its side, large text needs all of it. */}
      {height / fontScale < ROOM_FOR_SAMPLE ? null : <Sample />}
      <View className="gap-2">
        <Text
          accessibilityRole="header"
          className="text-foreground text-2xl font-semibold tracking-tight"
        >
          Know when a bot needs you
        </Text>
        <Text className="text-muted text-base font-normal">
          Get a notification for each new ask. You can change this in Settings.
        </Text>
      </View>
      <View className="flex-row gap-3">
        <Button
          size="lg"
          variant="secondary"
          className="flex-1"
          onPress={() => router.back()}
        >
          Not now
        </Button>
        <Button
          size="lg"
          className="flex-1"
          isDisabled={isAsking}
          onPress={async () => {
            setIsAsking(true);
            await askForPush();
            router.back();
          }}
        >
          Turn on
        </Button>
      </View>
    </View>
  );
};

export default AllowNotificationsScreen;
