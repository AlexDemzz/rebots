import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { setInboxLayout } from "@/inbox/layout";
import type { InboxLayout } from "@/inbox/layout";
import { LayoutPicker } from "@/inbox/layout-picker";
import { hideSplash } from "@/lib/splash";

/** Right after the first sign-in on this phone. Later the choice is in the settings. */
const ChooseLayoutScreen = () => {
  const [layout, setLayout] = useState<InboxLayout>("list");
  useEffect(hideSplash, []);
  return (
    <View className="bg-background px-safe pt-safe-offset-10 pb-safe-offset-3 flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName="w-full max-w-lg grow gap-8 self-center px-5 pb-8"
        alwaysBounceVertical={false}
      >
        <View className="gap-2">
          <Text
            accessibilityRole="header"
            className="text-foreground text-3xl font-semibold tracking-tight"
          >
            How do you want to answer your bots?
          </Text>
          <Text className="text-muted text-base font-normal">
            You can change this in Settings.
          </Text>
        </View>
        <LayoutPicker selected={layout} onSelect={setLayout} />
      </ScrollView>
      <View className="w-full max-w-lg self-center px-5">
        <Button size="lg" onPress={() => setInboxLayout(layout)}>
          Continue
        </Button>
      </View>
    </View>
  );
};

export default ChooseLayoutScreen;
