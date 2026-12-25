import { GroupedScreen } from "@/components/ui/grouped-screen";
import { ConnectLines } from "@/sources/connect-lines";
import { SourceScreen } from "@/sources/source-screen";

const ConnectAgentScreen = () => (
  <SourceScreen>
    {({ name }) => (
      <GroupedScreen>
        <ConnectLines allow={`pick ${name}, then choose Allow.`} />
      </GroupedScreen>
    )}
  </SourceScreen>
);

export default ConnectAgentScreen;
