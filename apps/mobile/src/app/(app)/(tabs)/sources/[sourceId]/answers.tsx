import { GroupedForm } from "@/components/ui/grouped-screen";
import { SourceScreen } from "@/sources/source-screen";
import { WebhookForm } from "@/sources/webhook-form";

const AnswersScreen = () => (
  <SourceScreen>
    {(source) => (
      <GroupedForm>
        <WebhookForm source={source} />
      </GroupedForm>
    )}
  </SourceScreen>
);

export default AnswersScreen;
