import { useRouter } from "expo-router";

import { ConnectFlow } from "@/sources/connect-flow";
import { SourceScreen } from "@/sources/source-screen";

const ConnectAgentScreen = () => {
  const router = useRouter();
  return (
    <SourceScreen>
      {({ id, name }) => (
        <ConnectFlow
          pick={name}
          onAddress={() =>
            router.navigate({
              pathname: "/sources/[sourceId]/connect-address",
              params: { sourceId: id },
            })
          }
        />
      )}
    </SourceScreen>
  );
};

export default ConnectAgentScreen;
