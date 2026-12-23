import { GroupedScreen } from "@/components/ui/grouped-screen";
import { ConnectLines } from "@/sources/connect-lines";
import { SourceScreen } from "@/sources/source-screen";

const ConnectAgentScreen = () => (
  <SourceScreen>
    {({ name }) => (
      <GroupedScreen>
        <ConnectLines>
          {`Add this server to any agent that files under ${name}, in the agent's own app or website. On the page that opens in the browser, pick ${name}.`}
        </ConnectLines>
      </GroupedScreen>
    )}
  </SourceScreen>
);

export default ConnectAgentScreen;
