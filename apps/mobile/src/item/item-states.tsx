import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";

/** Stands in for what the list doesn't know. Still, because it shows for a moment only. */
export const ItemSkeleton = ({ hasTitle }: { hasTitle: boolean }) => (
  <View
    accessible
    accessibilityLabel="Loading"
    accessibilityState={{ busy: true }}
    className="gap-3"
  >
    {hasTitle ? null : <View className="bg-key mb-2 h-6 w-3/4 rounded-lg" />}
    <View className="bg-key h-4 w-full rounded-lg" />
    <View className="bg-key h-4 w-2/3 rounded-lg" />
  </View>
);

/** Why there is no item to show. */
export const ItemMissing = ({
  title,
  children,
  onRetry,
}: {
  title: string;
  children: ReactNode;
  /** Missing when trying again would change nothing. */
  onRetry?: () => void;
}) => (
  <View className="items-start gap-4">
    <View className="gap-1">
      <Text
        accessibilityRole="header"
        className="text-foreground text-base font-medium"
      >
        {title}
      </Text>
      <Text className="text-muted text-base leading-6 font-normal">
        {children}
      </Text>
    </View>
    {onRetry ? (
      <Button variant="secondary" onPress={onRetry}>
        Try again
      </Button>
    ) : null}
  </View>
);
