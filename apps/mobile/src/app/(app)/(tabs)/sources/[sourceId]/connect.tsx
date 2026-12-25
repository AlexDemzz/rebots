import { useRouter } from "expo-router";

import { ConnectByMessage } from "@/sources/connect-lines";
import { SourceScreen } from "@/sources/source-screen";

const ConnectAgentScreen = () => {
  const router = useRouter();
  return (
    <SourceScreen>
      {({ id, name }) => (
        <ConnectByMessage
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
