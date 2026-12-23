import { Stack, useRouter } from "expo-router";

import { GroupedScreen } from "@/components/ui/grouped-screen";
import { ConnectLines } from "@/sources/connect-lines";

const ConnectScreen = () => {
  const router = useRouter();
  return (
    <>
      <GroupedScreen>
        <ConnectLines>
          You connect a platform from its own app or website, not from here. Add
          this server where your agents run. On first use it opens a page in the
          browser where you sign in and name the platform.
        </ConnectLines>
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
