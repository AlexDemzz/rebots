import { useRouter } from "expo-router";

import { Group, GroupRow } from "@/components/ui/group";
import { GroupedForm } from "@/components/ui/grouped-screen";
import { SourceScreen } from "@/sources/source-screen";
import { WebhookForm } from "@/sources/webhook-form";

const AnswersScreen = () => {
  const router = useRouter();
  return (
    <SourceScreen>
      {(source) => (
        <GroupedForm>
          <WebhookForm source={source} />
          {source.replyUrl ? (
            <Group footer="For the routine that receives the webhook.">
              <GroupRow
                title="Routine instructions"
                accessory="chevron"
                onPress={() =>
                  router.navigate({
                    pathname: "/sources/[sourceId]/routine",
                    params: { sourceId: source.id },
                  })
                }
              />
            </Group>
          ) : null}
        </GroupedForm>
      )}
    </SourceScreen>
  );
};

export default AnswersScreen;
