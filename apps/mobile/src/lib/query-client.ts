import type { AppRouter } from "@rebots/api/routers/index";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import {
  MutationCache,
  QueryCache,
  QueryClient,
  focusManager,
  onlineManager,
} from "@tanstack/react-query";
import type { PersistQueryClientProviderProps } from "@tanstack/react-query-persist-client";
import { isTRPCClientError } from "@trpc/client";
import * as Network from "expo-network";
import Storage from "expo-sqlite/kv-store";
import { AppState } from "react-native";
import { parse, stringify } from "superjson";

import { authClient } from "./auth-client";
import { saveChanges } from "./save-changes";
import { shareData } from "./share-data";
import { toast } from "./toast";

const DAY = 24 * 60 * 60 * 1000;
const CACHE_KEY = "rebots-query-cache";
/** Raise it when what the API answers changes shape: older copies on phones are then dropped. */
const CACHE_VERSION = "1";

export const trpcErrorCode = (error: unknown) =>
  isTRPCClientError<AppRouter>(error) ? error.data?.code : undefined;

/** The server has answered no. Anything else is the network, and worth another try. */
const isRefusal = (error: unknown) => trpcErrorCode(error) !== undefined;

const leaveEndedSession = (error: unknown) => {
  const ended = trpcErrorCode(error) === "UNAUTHORIZED";
  if (ended) {
    // Asking again drops the cached session, and the root layout shows the sign-in.
    void authClient.$store.notify("$sessionSignal");
  }
  return ended;
};

export const queryClient: QueryClient = new QueryClient({
  mutationCache: new MutationCache({ onError: leaveEndedSession }),
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (leaveEndedSession(error) || !isRefusal(error)) {
        return;
      }
      // A screen with nothing to show says it in place.
      if (query.getObserversCount() === 0 || query.state.data === undefined) {
        return;
      }
      toast.error({ title: error.message });
    },
  }),
  defaultOptions: {
    queries: {
      // As long as the persisted copy: a shorter gcTime drops restored queries at once.
      gcTime: 7 * DAY,
      staleTime: 15_000,
      structuralSharing: shareData,
      retry: (failures, error) => failures < 2 && !isRefusal(error),
    },
    // An answer that waits for the network could leave after its deadline: it fails now instead.
    mutations: { networkMode: "always" },
  },
});

const persister = saveChanges(
  createAsyncStoragePersister({
    storage: Storage,
    key: CACHE_KEY,
    throttleTime: 2000,
    // JSON would bring every Date back as a string.
    serialize: stringify,
    deserialize: parse,
  })
);

export const persistOptions = {
  persister,
  maxAge: 7 * DAY,
  buster: CACHE_VERSION,
  dehydrateOptions: {
    shouldDehydrateQuery: (query) =>
      query.state.status === "success" && query.meta?.persist !== false,
    shouldDehydrateMutation: () => false,
  },
} satisfies PersistQueryClientProviderProps["persistOptions"];

/** On signing out: the cache holds private questions, and the next account must not see them. */
export const clearQueryCache = async () => {
  queryClient.clear();
  await persister.removeClient();
};

/** Refetches when the app comes back. iOS also reports "inactive", for Control Center: not a return. */
export const connectQueryClient = () => {
  const appState = AppState.addEventListener("change", (state) => {
    if (state !== "inactive") {
      focusManager.setFocused(state === "active");
    }
  });
  onlineManager.setEventListener((setOnline) => {
    const network = Network.addNetworkStateListener((state) => {
      setOnline(state.isConnected !== false);
    });
    return () => network.remove();
  });
  return () => appState.remove();
};
