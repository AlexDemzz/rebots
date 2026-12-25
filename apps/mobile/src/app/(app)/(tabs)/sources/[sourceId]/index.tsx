import { countOf, pickupLine } from "@rebots/client/format";
import type { SourceDetail } from "@rebots/client/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { confirm } from "@/components/ui/confirm";
import { Group, GroupRow } from "@/components/ui/group";
import { GroupedScreen } from "@/components/ui/grouped-screen";
import { Icon } from "@/components/ui/icon";
import { SourceTile } from "@/components/ui/source-tile";
import { goToPlace } from "@/inbox/place";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/lib/trpc";
import { useNow } from "@/lib/use-now";
import { activity, hasFailed, replyMode } from "@/sources/describe";
import { SourceScreen } from "@/sources/source-screen";

const PausedAlert = ({ source }: { source: SourceDetail }) => {
  const title = `Answers to ${source.name} are paused`;
  const reason = source.replyDisabledReason ?? "The webhook said it is gone.";
  const fix = `Fix the webhook on ${source.name}, then check its URL in Answers and save it. Answers that didn't arrive are sent again.`;
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLabel={`${title}. ${reason}. ${fix}`}
      className="bg-danger-fill border-danger-edge flex-row gap-3 rounded-4xl border p-4"
    >
      {/* As high as a line of the title, to stand on its middle. */}
      <View className="h-6 justify-center">
        <Icon name="warning" color="danger" />
      </View>
      <View className="flex-1 gap-1">
        <Text className="text-danger text-base font-medium">{title}</Text>
        <Text className="text-foreground text-sm leading-5 font-normal">
          {reason}
        </Text>
        <Text className="text-foreground text-sm leading-5 font-normal">
          {fix}
        </Text>
      </View>
    </View>
  );
};

const DisconnectRow = ({ source }: { source: SourceDetail }) => {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();
  const remove = useMutation(
    trpc.sources.delete.mutationOptions({
      onSuccess: async () => {
        goToPlace({ sourceId: undefined });
        router.dismissTo("/sources");
        queryClient.setQueryData(trpc.sources.list.queryKey(), (sources) =>
          sources?.filter(({ id }) => id !== source.id)
        );
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: trpc.sources.list.queryKey(),
          }),
          queryClient.invalidateQueries({ queryKey: trpc.inbox.pathKey() }),
        ]);
      },
      onError: (error) =>
        toast.error({
          title: `${source.name} is still connected`,
          description: error.message,
        }),
    })
  );
  const ask = () =>
    confirm({
      title: `Disconnect ${source.name}?`,
      message:
        source.itemCount === 0
          ? "Its agents lose access to the inbox. This can't be undone."
          : `Its ${countOf(source.itemCount, "item", "items")} and their history go too, and its agents lose access to the inbox. This can't be undone.`,
      cancel: "Keep it",
      action: "Disconnect",
      isDestructive: true,
      onConfirm: () => remove.mutate({ id: source.id }),
    });
  return (
    <GroupRow
      tone="danger"
      title={remove.isPending ? "Disconnecting…" : `Disconnect ${source.name}`}
      isDisabled={remove.isPending}
      onPress={ask}
    />
  );
};

const deliveriesValue = (source: SourceDetail) => {
  const failed = source.deliveries.filter(hasFailed).length;
  return failed > 0 ? `${failed} failed` : undefined;
};

const SourceDetailContent = ({ source }: { source: SourceDetail }) => {
  const router = useRouter();
  const now = useNow(60_000);
  const params = { sourceId: source.id };
  const { filed, call } = activity(source, now);
  const failures = deliveriesValue(source);
  return (
    <GroupedScreen>
      {/* The page writes the name itself. This one is for the back button of the next. */}
      <Stack.Screen options={{ title: source.name, headerTitle: "" }} />
      <View className="items-start gap-4">
        <SourceTile source={source} size="lg" />
        <View className="gap-1">
          <Text
            accessibilityRole="header"
            className="text-foreground text-2xl font-semibold"
          >
            {source.name}
          </Text>
          <Text className="text-muted text-base font-normal">{filed}</Text>
          <Text className="text-muted text-base font-normal">{call}</Text>
        </View>
        <Button
          variant="secondary"
          onPress={() => {
            goToPlace({ view: "needs", sourceId: source.id });
            router.navigate("/");
          }}
        >
          Open inbox
        </Button>
      </View>

      {source.replyDisabledAt ? <PausedAlert source={source} /> : null}

      <Group>
        <GroupRow
          title="Platform and name"
          accessory="chevron"
          onPress={() =>
            router.navigate({
              pathname: "/sources/[sourceId]/identity",
              params,
            })
          }
        />
        <GroupRow
          title="Connect another bot"
          accessory="chevron"
          onPress={() =>
            router.navigate({ pathname: "/sources/[sourceId]/connect", params })
          }
        />
      </Group>

      <Group
        footer={
          source.replyUrl && !source.replyDisabledAt
            ? undefined
            : pickupLine(source.answersCheckedAt, now)
        }
      >
        <GroupRow
          title="Answers"
          value={replyMode(source)}
          valueTone={source.replyDisabledAt ? "danger" : "muted"}
          accessory="chevron"
          onPress={() =>
            router.navigate({ pathname: "/sources/[sourceId]/answers", params })
          }
        />
        {source.replyUrl ? (
          <GroupRow
            title="Recent deliveries"
            value={failures}
            valueTone="danger"
            accessory="chevron"
            onPress={() =>
              router.navigate({
                pathname: "/sources/[sourceId]/deliveries",
                params,
              })
            }
          />
        ) : null}
      </Group>

      <Group footer="Deletes the source and its items. Its agents lose access to the inbox.">
        <DisconnectRow source={source} />
      </Group>
    </GroupedScreen>
  );
};

const SourceDetailScreen = () => (
  <SourceScreen>
    {(source) => <SourceDetailContent source={source} />}
  </SourceScreen>
);

export default SourceDetailScreen;
