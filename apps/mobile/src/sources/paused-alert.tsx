import { READ_ANSWERS_MESSAGE } from "@rebots/client/install";
import type { SourceDetail } from "@rebots/client/types";
import { Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";

const UNTIL_IT_WORKS = `Until it works, tell your bot “${READ_ANSWERS_MESSAGE}” to give it your answers.`;

/** Why a webhook gets no answers, until a test arrives. */
export const PausedAlert = ({
  source,
  title = "The webhook is paused",
  fix = UNTIL_IT_WORKS,
}: {
  source: Pick<SourceDetail, "replyDisabledReason">;
  title?: string;
  /** What to do until it works. */
  fix?: string | null;
}) => {
  const reason = source.replyDisabledReason ?? "The webhook said it is gone.";
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLabel={[`${title}.`, reason, fix].filter(Boolean).join(" ")}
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
        {fix ? (
          <Text className="text-foreground text-sm leading-5 font-normal">
            {fix}
          </Text>
        ) : null}
      </View>
    </View>
  );
};
