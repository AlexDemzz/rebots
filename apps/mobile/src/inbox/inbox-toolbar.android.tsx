import FilterList from "@expo/material-symbols/filter_list.xml";
import type { SourceListItem } from "@rebots/client/types";
import { Stack } from "expo-router";
import type { BottomSheetRef } from "heroui-native/bottom-sheet";
import { useRef } from "react";
import { View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { MenuSheet, MenuSheetItem } from "@/components/ui/menu-sheet";
import { SourceTile } from "@/components/ui/source-tile";

/** Picks whose asks are listed. */
export const InboxToolbar = ({
  sources,
  selected,
  onSelect,
}: {
  sources: SourceListItem[];
  selected: string | undefined;
  onSelect: (id: string | undefined) => void;
}) => {
  const sheet = useRef<BottomSheetRef>(null);
  const pick = (id: string | undefined) => () => {
    sheet.current?.dismiss();
    onSelect(id);
  };
  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          accessibilityLabel="Filter by source"
          icon={FilterList}
          onPress={() => {
            sheet.current?.present();
          }}
        />
      </Stack.Toolbar>
      <MenuSheet ref={sheet} title="Show asks from">
        <MenuSheetItem
          icon={
            <View className="size-9 items-center justify-center">
              <Icon name="inbox" size={22} color="muted" />
            </View>
          }
          isSelected={selected === undefined}
          onPress={pick(undefined)}
        >
          All inboxes
        </MenuSheetItem>
        {sources.map((source) => (
          <MenuSheetItem
            key={source.id}
            icon={<SourceTile source={source} />}
            isSelected={selected === source.id}
            onPress={pick(source.id)}
          >
            {source.name}
          </MenuSheetItem>
        ))}
      </MenuSheet>
    </>
  );
};
