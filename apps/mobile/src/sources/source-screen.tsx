import type { SourceDetail } from "@rebots/client/types";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { trpcErrorCode } from "@/lib/query-client";

import { useSource } from "./use-source";

/** Draws a screen of a source once it is there, and says so when it can't be. */
export const SourceScreen = ({
  children,
}: {
  children: (source: SourceDetail) => ReactNode;
}) => {
  const { data, error, refetch } = useSource();
  // Disconnected elsewhere: the copy kept on the phone no longer stands for anything.
  const isGone = trpcErrorCode(error) === "NOT_FOUND";
  if (data && !isGone) {
    return children(data);
  }
  if (!error) {
    return (
      <View className="px-safe flex-1 items-center justify-center">
        <Spinner />
      </View>
    );
  }
  return (
    <View className="px-safe-offset-6 flex-1 items-center justify-center gap-4 py-6">
      <Text className="text-foreground text-center text-base font-normal">
        {isGone
          ? "This source is no longer connected."
          : "Unable to load the source. Check your connection and try again."}
      </Text>
      {isGone ? null : (
        <Button
          variant="secondary"
          onPress={() => {
            refetch();
          }}
        >
          Try again
        </Button>
      )}
    </View>
  );
};
