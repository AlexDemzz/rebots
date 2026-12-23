import Add from "@expo/material-symbols/add.xml";
import { countOf } from "@rebots/client/format";
import type { SourceListItem } from "@rebots/client/types";
import { useQuery } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { RefreshControl, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Group, GroupRow } from "@/components/ui/group";
import { GroupedScreen } from "@/components/ui/grouped-screen";
import { SourceTile } from "@/components/ui/source-tile";
import { useTRPC } from "@/lib/trpc";
import { useNow } from "@/lib/use-now";
import { lastCall, replyMode } from "@/sources/describe";

const SourceRow = ({
  source,
  now,
  onPress,
}: {
  source: SourceListItem;
  now: number;
  onPress: () => void;
}) => {
  const call = source.lastSeenAt ? lastCall(source.lastSeenAt, now) : null;
  const mode = replyMode(source);
  const facts = call ? [call.text, mode] : ["Not connected"];
  const needs = source.openCount;
  return (
    <GroupRow
      title={source.name}
      prefix={<SourceTile source={source} />}
      description={
        <View className="flex-row flex-wrap gap-x-3">
          {call ? (
            <>
              <Text
                className={
                  call.isStale
                    ? "text-warning text-sm font-normal"
                    : "text-muted text-sm font-normal"
                }
              >
                {call.text}
              </Text>
              <Text
                className={
                  source.replyDisabledAt
                    ? "text-danger text-sm font-normal"
                    : "text-muted text-sm font-normal"
                }
              >
                {mode}
              </Text>
            </>
          ) : (
            <Text className="text-muted text-sm font-normal">
              Not connected
            </Text>
          )}
        </View>
      }
      value={needs > 0 ? String(needs) : undefined}
      accessory="chevron"
      accessibilityLabel={[
        source.name,
        ...facts,
        needs > 0 ? countOf(needs, "item needs you", "items need you") : null,
      ]
        .filter(Boolean)
        .join(", ")}
      onPress={onPress}
    />
  );
};

const SourcesScreen = () => {
  const trpc = useTRPC();
  const router = useRouter();
  const { data, isError, refetch } = useQuery(trpc.sources.list.queryOptions());
  const now = useNow(60_000);
  const [pulling, setPulling] = useState(false);
  const connect = () => router.navigate("/sources/connect");

  return (
    <>
      <GroupedScreen
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={async () => {
              setPulling(true);
              await refetch();
              setPulling(false);
            }}
          />
        }
      >
        {data && data.length > 0 ? (
          <Group footer="The number is how many items need you.">
            {data.map((source) => (
              <SourceRow
                key={source.id}
                source={source}
                now={now}
                onPress={() =>
                  router.navigate({
                    pathname: "/sources/[sourceId]",
                    params: { sourceId: source.id },
                  })
                }
              />
            ))}
          </Group>
        ) : null}
        {data?.length === 0 ? (
          <View className="items-start gap-4 px-4 py-4">
            <View className="gap-1">
              <Text className="text-foreground text-base font-medium">
                No platform connected yet
              </Text>
              <Text className="text-muted text-base font-normal">
                Connect one and its bots can start filing items.
              </Text>
            </View>
            <Button onPress={connect}>Connect a platform</Button>
          </View>
        ) : null}
        {!data && isError ? (
          <Text className="text-muted px-4 py-4 text-base font-normal">
            Unable to load your sources. Check your connection, then pull to
            refresh.
          </Text>
        ) : null}
      </GroupedScreen>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          accessibilityLabel="Connect a platform"
          icon={process.env.EXPO_OS === "ios" ? "plus" : Add}
          onPress={connect}
        />
      </Stack.Toolbar>
    </>
  );
};

export default SourcesScreen;
