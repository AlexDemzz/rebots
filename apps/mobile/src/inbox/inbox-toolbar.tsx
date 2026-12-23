import FilterList from "@expo/material-symbols/filter_list.xml";
import Style from "@expo/material-symbols/style.xml";
import type { SourceListItem } from "@rebots/client/types";
import { Stack } from "expo-router";

// Android takes an image only: an SF Symbol name there hides the whole button.
const iconFor = (selected: string | undefined) => {
  if (process.env.EXPO_OS !== "ios") {
    return FilterList;
  }
  return selected
    ? "line.3.horizontal.decrease.circle.fill"
    : "line.3.horizontal.decrease";
};

/** Opens the pile of cards, and picks whose asks are listed. Placed after the list: the large title only folds when the list comes first. */
export const InboxToolbar = ({
  sources,
  selected,
  onSelect,
  onOpenDeck,
}: {
  sources: SourceListItem[];
  selected: string | undefined;
  onSelect: (id: string | undefined) => void;
  /** Goes through the asks one by one. Missing when none is waiting. */
  onOpenDeck: (() => void) | undefined;
}) => (
  <Stack.Toolbar placement="right">
    <Stack.Toolbar.Button
      accessibilityLabel="Answer one by one"
      icon={process.env.EXPO_OS === "ios" ? "rectangle.stack" : Style}
      hidden={!onOpenDeck}
      onPress={onOpenDeck}
    />
    <Stack.Toolbar.Menu
      accessibilityLabel="Filter by source"
      icon={iconFor(selected)}
    >
      <Stack.Toolbar.MenuAction
        isOn={selected === undefined}
        onPress={() => onSelect(undefined)}
      >
        All inboxes
      </Stack.Toolbar.MenuAction>
      <Stack.Toolbar.Menu inline title="Sources">
        {sources.map(({ id, name }) => (
          <Stack.Toolbar.MenuAction
            key={id}
            isOn={selected === id}
            onPress={() => onSelect(id)}
          >
            {name}
          </Stack.Toolbar.MenuAction>
        ))}
      </Stack.Toolbar.Menu>
    </Stack.Toolbar.Menu>
  </Stack.Toolbar>
);
