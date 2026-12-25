import { Stack, useRouter } from "expo-router";

import { GroupedScreen } from "@/components/ui/grouped-screen";
import { ConnectLines } from "@/sources/connect-lines";

const ConnectScreen = () => {
  const router = useRouter();
  return (
    <>
      <GroupedScreen>
        <ConnectLines allow="then choose Allow." />
      </GroupedScreen>
      {process.env.EXPO_OS === "ios" ? (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Button onPress={() => router.back()}>
            Done
          </Stack.Toolbar.Button>
        </Stack.Toolbar>
      ) : null}
    </>
  );
};

export default ConnectScreen;
