import "../global.css";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { HeroUINativeProvider } from "heroui-native/provider";
import type { HeroUINativeConfig } from "heroui-native/provider";
import { useToast } from "heroui-native/toast";
import { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { authClient } from "@/lib/auth-client";
import {
  connectQueryClient,
  persistOptions,
  queryClient,
} from "@/lib/query-client";
import { hideSplash } from "@/lib/splash";
import { connectToasts } from "@/lib/toast";
import { TRPCProvider, trpcClient } from "@/lib/trpc";
import { useNavigationTheme } from "@/theme/navigation-theme";

void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: false, duration: 0 });

const HEROUI_CONFIG = {
  devInfo: { stylingPrinciples: false },
  // At the top: at the bottom a notice would lie on the answers of the next item.
  toast: { defaultProps: { placement: "top" } },
} satisfies HeroUINativeConfig;

const Navigation = () => {
  const session = authClient.useSession();
  const { toast } = useToast();
  const isSignedIn = Boolean(session.data);
  const [isKnown, setIsKnown] = useState(false);

  useEffect(() => connectToasts(toast), [toast]);
  useEffect(() => {
    // Signed in, the inbox hides it once its rows are there.
    if (!session.isPending && !isSignedIn) {
      hideSplash();
    }
  }, [session.isPending, isSignedIn]);

  // Signed out, Better Auth is "pending" again each time it asks, which it does on every return to
  // the app: taking the screens away then would lose the code step, or leave nothing at all.
  if (!isKnown && (isSignedIn || !session.isPending)) {
    setIsKnown(true);
  }
  if (!isKnown) {
    return null;
  }
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="sign-in" options={{ animation: "fade" }} />
      </Stack.Protected>
    </Stack>
  );
};

const RootLayout = () => {
  const theme = useNavigationTheme();
  useEffect(connectQueryClient, []);
  return (
    <GestureHandlerRootView className="flex-1">
      <KeyboardProvider>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={persistOptions}
        >
          <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
            <HeroUINativeProvider config={HEROUI_CONFIG}>
              <ThemeProvider value={theme}>
                <Navigation />
              </ThemeProvider>
            </HeroUINativeProvider>
          </TRPCProvider>
        </PersistQueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
