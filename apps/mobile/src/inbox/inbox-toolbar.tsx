import type { InboxCounts, SourceListItem } from "@rebots/client/types";
import { holds } from "@rebots/client/views";
import { Stack } from "expo-router";
import { Platform } from "react-native";

import { usePanes } from "@/panes/use-panes";

import { goHome, goToPlace, isHome } from "./place";
import type { InboxPlace } from "./place";
import { VIEWS } from "./views";

/** Leads to the other views and to the inbox of one source, and back. Placed after the list: the large title only folds when the list comes first. */
export const InboxToolbar = ({
  sources,
  counts,
  place,
}: {
  sources: SourceListItem[];
  counts: InboxCounts | undefined;
  place: InboxPlace;
}) => {
  // Beside an ask the list is narrow, and its end lies under the tab bar of an iPad.
  const { isWide } = usePanes();
  const isAtStart = isWide && Platform.OS === "ios" && Platform.isPad;
  const back = (
    <Stack.Toolbar.Button
      accessibilityLabel="Back to the inbox"
      icon="chevron.backward"
      hidden={isHome(place)}
      onPress={goHome}
    />
  );
  const menu = (
    <Stack.Toolbar.Menu
      accessibilityLabel="Views and sources"
      icon="line.3.horizontal"
    >
      {VIEWS.map(({ view, label, symbol }) => (
        <Stack.Toolbar.MenuAction
          key={view}
          icon={symbol}
          isOn={place.view === view && !place.sourceId}
          subtitle={holds(counts, view)}
          onPress={() => goToPlace({ view, sourceId: undefined })}
        >
          {label}
        </Stack.Toolbar.MenuAction>
      ))}
      <Stack.Toolbar.Menu inline title="Sources">
        {sources.map(({ id, name }) => (
          <Stack.Toolbar.MenuAction
            key={id}
            isOn={place.sourceId === id}
            onPress={() => goToPlace({ view: "needs", sourceId: id })}
          >
            {name}
          </Stack.Toolbar.MenuAction>
        ))}
      </Stack.Toolbar.Menu>
    </Stack.Toolbar.Menu>
  );
  // One toolbar per side: a second one on the same side replaces the first.
  return isAtStart ? (
    <Stack.Toolbar placement="left">
      {back}
      {menu}
    </Stack.Toolbar>
  ) : (
    <>
      <Stack.Toolbar placement="left">{back}</Stack.Toolbar>
      <Stack.Toolbar placement="right">{menu}</Stack.Toolbar>
    </>
  );
};
