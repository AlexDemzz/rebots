import { CopyBlock } from "@/components/ui/copy-block";
import { GroupedScreen } from "@/components/ui/grouped-screen";
import { ANSWERS_ROUTINE_RULES } from "@/sources/instructions";

const RoutineScreen = () => (
  <GroupedScreen>
    <CopyBlock
      label="Instructions for the routine that receives the webhook"
      value={ANSWERS_ROUTINE_RULES}
    />
  </GroupedScreen>
);

export default RoutineScreen;
