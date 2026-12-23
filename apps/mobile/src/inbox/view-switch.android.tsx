import { Tabs } from "heroui-native/tabs";
import { View } from "react-native";

import { goToPlace, useInboxPlace } from "./place";
import { VIEWS } from "./views";

/**
 * The inbox's four views, as the web's ViewTabs: plain words, with a faint pill behind the open one.
 * Material's segmented buttons keep the system's colors and font, and cut words in two in large text.
 */
export const ViewSwitch = () => {
  const { view } = useInboxPlace();
  return (
    // The first word, and not its pill, stands on the edge of the page's title.
    <View className="px-1 pb-1">
      <Tabs
        value={view}
        onValueChange={(next) => {
          const entry = VIEWS.find((candidate) => candidate.view === next);
          if (entry) {
            goToPlace({ view: entry.view });
          }
        }}
      >
        <Tabs.List className="self-stretch bg-transparent p-0">
          <Tabs.ScrollView
            className="my-0 rounded-none"
            contentContainerClassName="p-0"
          >
            {/* Lower than the words' touch area. */}
            <Tabs.Indicator className="top-0 bg-transparent py-1 shadow-none">
              <View className="bg-default flex-1 rounded-full" />
            </Tabs.Indicator>
            {VIEWS.map((entry) => (
              <Tabs.Trigger
                key={entry.view}
                value={entry.view}
                className="min-h-11 px-3"
              >
                <Tabs.Label>{entry.label}</Tabs.Label>
              </Tabs.Trigger>
            ))}
          </Tabs.ScrollView>
        </Tabs.List>
      </Tabs>
    </View>
  );
};
