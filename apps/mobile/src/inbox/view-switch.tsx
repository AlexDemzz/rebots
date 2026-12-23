import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { View } from "react-native";

import { goToPlace, useInboxPlace } from "./place";
import { VIEWS } from "./views";

const LABELS = VIEWS.map(({ label }) => label);

/** The system's control for the inbox's four views. */
export const ViewSwitch = () => {
  const { view } = useInboxPlace();
  return (
    <View className="px-4 pt-1 pb-2">
      <SegmentedControl
        values={LABELS}
        selectedIndex={VIEWS.findIndex((entry) => entry.view === view)}
        onChange={({ nativeEvent }) => {
          const next = VIEWS[nativeEvent.selectedSegmentIndex];
          if (next) {
            goToPlace({ view: next.view });
          }
        }}
      />
    </View>
  );
};
