import type { SourceListItem } from "@rebots/client/types";
import { Stack } from "expo-router";

/** Picks whose asks are listed. Placed after the list: the large title only folds when the list comes first. */
export const InboxToolbar = ({
  sources,
  selected,
  onSelect,
}: {
  sources: SourceListItem[];
  selected: string | undefined;
  onSelect: (id: string | undefined) => void;
}) => (
  <Stack.Toolbar placement="right">
    <Stack.Toolbar.Menu
      accessibilityLabel="Filter by source"
      icon={
        selected
          ? "line.3.horizontal.decrease.circle.fill"
          : "line.3.horizontal.decrease"
      }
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
