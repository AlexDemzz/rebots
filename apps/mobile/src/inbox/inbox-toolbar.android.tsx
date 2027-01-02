import type { InboxCounts, SourceListItem } from "@rebots/client/types";
import { holds } from "@rebots/client/views";
import { Stack, useFocusEffect } from "expo-router";
import type { BottomSheetRef } from "heroui-native/bottom-sheet";
import { useCallback, useRef } from "react";
import { BackHandler, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { MenuSheet, MenuSheetItem } from "@/components/ui/menu-sheet";
import { SourceTile } from "@/components/ui/source-tile";

import { goHome, goToPlace, isHome } from "./place";
import type { InboxPlace } from "./place";
import { VIEWS } from "./views";

/** Leads to the other views and to the inbox of one source, and back. */
export const InboxToolbar = ({
  sources,
  counts,
  place,
}: {
  sources: SourceListItem[];
  counts: InboxCounts | undefined;
  place: InboxPlace;
}) => {
  const sheet = useRef<BottomSheetRef>(null);
  const isAway = !isHome(place);
  const go = (next: InboxPlace) => () => {
    sheet.current?.dismiss();
    goToPlace(next);
  };

  // The system's back gesture leaves the view first, and the app after it. Only while this page is
  // in front: it stays mounted under an open item and behind the other tabs.
  useFocusEffect(
    useCallback(() => {
      if (!isAway) {
        return;
      }
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          goHome();
          return true;
        }
      );
      return () => subscription.remove();
    }, [isAway])
  );

  return (
    <>
      {isAway ? (
        <Stack.Toolbar asChild placement="left">
          <Button
            isIconOnly
            variant="ghost"
            accessibilityLabel="Back to the inbox"
            onPress={goHome}
          >
            <Icon name="back" size={22} />
          </Button>
        </Stack.Toolbar>
      ) : null}
      <Stack.Toolbar asChild placement="right">
        <Button
          isIconOnly
          variant="ghost"
          accessibilityLabel="Views and sources"
          onPress={() => {
            sheet.current?.present();
          }}
        >
          <Icon name="menu" size={22} />
        </Button>
      </Stack.Toolbar>
      <MenuSheet ref={sheet} title="Go to">
        {VIEWS.map(({ view, label, icon }) => (
          <MenuSheetItem
            key={view}
            icon={
              <View className="size-9 items-center justify-center">
                <Icon name={icon} size={22} color="muted" />
              </View>
            }
            value={holds(counts, view)}
            isSelected={place.view === view && !place.sourceId}
            onPress={go({ view, sourceId: undefined })}
          >
            {label}
          </MenuSheetItem>
        ))}
        {sources.map((source) => (
          <MenuSheetItem
            key={source.id}
            icon={<SourceTile source={source} />}
            isSelected={place.sourceId === source.id}
            onPress={go({ view: "needs", sourceId: source.id })}
          >
            {source.name}
          </MenuSheetItem>
        ))}
      </MenuSheet>
    </>
  );
};
