import type { SourceDetail } from "@rebots/client/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { RefreshControl, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Group, GroupItem } from "@/components/ui/group";
import { GroupedScreen } from "@/components/ui/grouped-screen";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/lib/trpc";
import {
  DELIVERY_STATUS,
  deliveryError,
  deliveryFacts,
  hasFailed,
} from "@/sources/describe";
import type { SourceDelivery } from "@/sources/describe";
import { SourceScreen } from "@/sources/source-screen";
import { useSource } from "@/sources/use-source";

const DeliveryRow = ({
  delivery,
  isRetrying,
  onRetry,
}: {
  delivery: SourceDelivery;
  isRetrying: boolean;
  onRetry: () => void;
}) => {
  const error = deliveryError(delivery);
  const failed = hasFailed(delivery);
  return (
    <View className="min-h-13 flex-row flex-wrap items-center gap-3 px-4 py-3">
      <View accessible className="min-w-48 flex-1 gap-0.5">
        <View className="flex-row flex-wrap items-baseline gap-x-3">
          <Text
            className={
              failed
                ? "text-danger text-base font-medium"
                : "text-foreground text-base font-medium"
            }
          >
            {DELIVERY_STATUS[delivery.status]}
          </Text>
          <Text className="text-muted text-sm font-normal">
            {delivery.eventType}
          </Text>
        </View>
        <View className="flex-row flex-wrap gap-x-3">
          {deliveryFacts(delivery).map((fact) => (
            <Text
              key={fact}
              className="text-muted text-sm font-normal tabular-nums"
            >
              {fact}
            </Text>
          ))}
        </View>
        {error ? (
          <Text className="text-muted text-sm leading-5 font-normal">
            {error}
          </Text>
        ) : null}
      </View>
      {failed ? (
        <Button
          variant="secondary"
          size="sm"
          isDisabled={isRetrying}
          onPress={onRetry}
        >
          Retry
        </Button>
      ) : null}
    </View>
  );
};

const Deliveries = ({ source }: { source: SourceDetail }) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { refetch } = useSource();
  const [pulling, setPulling] = useState(false);
  const retry = useMutation(
    trpc.inbox.retryDelivery.mutationOptions({
      onSuccess: async (result) => {
        const say = result.ok ? toast.info : toast.error;
        say({ title: result.message });
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: trpc.sources.get.queryKey({ id: source.id }),
          }),
          queryClient.invalidateQueries({ queryKey: trpc.inbox.pathKey() }),
        ]);
      },
      onError: (error) => toast.error({ title: error.message }),
    })
  );
  return (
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
      {source.deliveries.length === 0 ? (
        <Text className="text-muted px-4 text-base font-normal">
          Nothing sent yet.
        </Text>
      ) : (
        <Group>
          {source.deliveries.map((delivery) => (
            <GroupItem key={delivery.id}>
              <DeliveryRow
                delivery={delivery}
                isRetrying={retry.isPending}
                onRetry={() => retry.mutate({ id: delivery.id })}
              />
            </GroupItem>
          ))}
        </Group>
      )}
    </GroupedScreen>
  );
};

const DeliveriesScreen = () => (
  <SourceScreen>{(source) => <Deliveries source={source} />}</SourceScreen>
);

export default DeliveriesScreen;
