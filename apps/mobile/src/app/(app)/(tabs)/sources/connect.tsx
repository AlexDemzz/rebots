import { useRouter } from "expo-router";

import { ConnectFlow } from "@/sources/connect-flow";

const ConnectScreen = () => {
  const router = useRouter();
  return (
    <ConnectFlow
      onAddress={() => router.navigate("/sources/connect-address")}
    />
  );
};

export default ConnectScreen;
