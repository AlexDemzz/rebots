import { ANSWERS_ROUTINE_RULES } from "@rebots/api/inbox/agent-rules";

import { CopyBlock } from "@/components/ui/copy-block";
import { GroupedScreen } from "@/components/ui/grouped-screen";

const RoutineScreen = () => (
  <GroupedScreen>
    <CopyBlock
      label="Instructions for the routine that receives the webhook"
      name="instructions"
      value={ANSWERS_ROUTINE_RULES}
      isLong
    />
  </GroupedScreen>
);

export default RoutineScreen;
