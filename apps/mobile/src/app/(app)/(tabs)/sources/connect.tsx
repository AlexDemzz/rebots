import { useRouter } from "expo-router";

import { ConnectByMessage } from "@/sources/connect-lines";

const ConnectScreen = () => {
  const router = useRouter();
  return (
    <ConnectByMessage
      onAddress={() => router.navigate("/sources/connect-address")}
    />
  );
};

export default ConnectScreen;
