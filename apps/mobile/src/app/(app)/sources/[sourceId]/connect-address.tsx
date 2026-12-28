import { ConnectByAddress } from "@/sources/connect-lines";
import { SourceScreen } from "@/sources/source-screen";

const ConnectAgentAddressScreen = () => (
  <SourceScreen>{({ name }) => <ConnectByAddress pick={name} />}</SourceScreen>
);

export default ConnectAgentAddressScreen;
