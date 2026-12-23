import "../global.css";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { setBackgroundColorAsync } from "expo-system-ui";
import { HeroUINativeProvider } from "heroui-native/provider";
import type { HeroUINativeConfig } from "heroui-native/provider";
import { useToast } from "heroui-native/toast";
import { useEffect, useState } from "react";
import { StatusBar, useWindowDimensions } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import { startAnalytics } from "@/analytics/posthog";
import { ConfirmHost } from "@/components/ui/confirm";
import { authClient } from "@/lib/auth-client";
import {
  connectQueryClient,
  persistOptions,
  queryClient,
} from "@/lib/query-client";
import { hideSplash } from "@/lib/splash";
import { connectToasts } from "@/lib/toast";
import { TRPCProvider, trpcClient } from "@/lib/trpc";
import { restoreColorTheme } from "@/theme/color-theme";
import { useNavigationTheme } from "@/theme/navigation-theme";

restoreColorTheme();
void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: false, duration: 0 });

const isAndroid = process.env.EXPO_OS === "android";
const NOTICE_WIDTH = 440;

const useHeroConfig = (): HeroUINativeConfig => {
  const { top, right } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // A wide screen has buttons to keep clear on both sides, and an iPhone Duo a column at its end.
  const side = Math.max(12, (width - NOTICE_WIDTH) / 2);
  return {
    devInfo: { stylingPrinciples: false },
    toast: {
      // At the top: at the bottom a notice would lie on the answers of the next item.
      defaultProps: { placement: "top" },
      insets: {
        // Android's header is lower than HeroUI counts on, and the notice would lie on the tabs. An
        // iPhone Duo has its clock at the side, so nothing keeps the notice off its top edge.
        top: isAndroid ? top + 4 : Math.max(top, 12),
        left: side,
        right: Math.max(side, right),
      },
    },
  };
};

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
  const heroConfig = useHeroConfig();
  const paper = String(useCSSVariable("--color-background"));
  useEffect(connectQueryClient, []);
  useEffect(startAnalytics, []);
  // What is behind every page is white or black until told otherwise.
  useEffect(() => {
    void setBackgroundColorAsync(paper);
  }, [paper]);
  return (
    <GestureHandlerRootView className="flex-1">
      {/* Preloading the keyboard holds the launch on iOS. */}
      <KeyboardProvider preload={false}>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={persistOptions}
        >
          <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
            <HeroUINativeProvider config={heroConfig}>
              <ThemeProvider value={theme}>
                {/* iOS picks the color of its icons from the page. Android leaves them white. */}
                {isAndroid ? (
                  <StatusBar
                    barStyle={theme.dark ? "light-content" : "dark-content"}
                  />
                ) : null}
                <Navigation />
                <ConfirmHost />
              </ThemeProvider>
            </HeroUINativeProvider>
          </TRPCProvider>
        </PersistQueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
