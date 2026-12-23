import {
  Stack,
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from "expo-router";
import type { NativeStackNavigationProp } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { useEffect } from "react";
import { View, useWindowDimensions } from "react-native";

import { useInboxLayout } from "@/inbox/layout";
import { useInboxPlace } from "@/inbox/place";
import { ItemHeading } from "@/item/item-heading";
import { ItemToolbar } from "@/item/item-toolbar";
import { ItemView } from "@/item/item-view";
import { useItemTools } from "@/item/use-item-tools";
import { selectItem } from "@/panes/selected";
import { usePanes } from "@/panes/use-panes";
import { centeredTitle } from "@/theme/page-width";

const ItemPage = () => {
  const { id, reply } = useLocalSearchParams<{ id: string; reply?: string }>();
  const navigation =
    useNavigation<
      NativeStackNavigationProp<{ item: { id: string; reply?: string } }>
    >();
  const headerHeight = useHeaderHeight();
  const { width } = useWindowDimensions();
  const { view } = useInboxPlace();
  const isFromCards = useInboxLayout() === "cards" && view === "needs";
  const tools = useItemTools(id);
  return (
    <>
      <Stack.Screen options={centeredTitle(width)} />
      <ItemView
        id={id}
        isWriting={reply !== undefined}
        headerHeight={headerHeight}
        onLeave={(nextId) => {
          // Opened from the pile, it goes back to it: the next ask is the card on top.
          if (nextId && !isFromCards) {
            // This screen's own params: a sheet may still be over it.
            navigation.setParams({ id: nextId, reply: undefined });
          } else {
            navigation.goBack();
          }
        }}
      />
      {tools ? (
        <>
          <Stack.Title asChild>
            <ItemHeading
              source={tools.item.source}
              bot={tools.item.bot}
              createdAt={tools.item.createdAt}
              tools={(tools.isAnswerable ? 2 : 0) + (tools.onOpen ? 1 : 0)}
            />
          </Stack.Title>
          <ItemToolbar {...tools} />
        </>
      ) : null}
    </>
  );
};

/** A notification, a link, or a phone that was just unfolded: the ask goes beside the list. */
const MoveBeside = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => {
    selectItem(id);
    router.dismissTo("/");
  }, [id, router]);
  return <View className="bg-surface flex-1" />;
};

const ItemScreen = () => (usePanes().isWide ? <MoveBeside /> : <ItemPage />);

export default ItemScreen;
