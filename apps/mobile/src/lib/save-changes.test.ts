import { QueryClient, dehydrate } from "@tanstack/react-query";
import type {
  PersistedClient,
  Persister,
} from "@tanstack/react-query-persist-client";
import { describe, expect, it } from "vitest";

import { saveChanges } from "./save-changes";
import { shareData } from "./share-data";

const DAY = 24 * 60 * 60 * 1000;

const setUp = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { structuralSharing: shareData } },
  });
  const saves: PersistedClient[] = [];
  let stored: PersistedClient | undefined;
  const storage: Persister = {
    persistClient: (client) => {
      stored = client;
      saves.push(client);
    },
    restoreClient: () => stored,
    removeClient: () => {
      stored = undefined;
    },
  };
  const persister = saveChanges(storage);
  return {
    queryClient,
    persister,
    saves,
    save: (timestamp = 0) =>
      persister.persistClient({
        timestamp,
        buster: "",
        clientState: dehydrate(queryClient),
      }),
  };
};

const fetched = () => [{ id: "a", createdAt: new Date(1000) }];

describe(saveChanges, () => {
  it("writes once for fetches that bring the same", async () => {
    const { queryClient, save, saves } = setUp();
    queryClient.setQueryData(["list"], fetched());
    await save();
    queryClient.setQueryData(["list"], fetched());
    await save();

    expect(saves).toHaveLength(1);
  });

  it("writes a change, a new query and a query that went away", async () => {
    const { queryClient, save, saves } = setUp();
    queryClient.setQueryData(["list"], fetched());
    await save();
    queryClient.setQueryData(["list"], []);
    await save();
    queryClient.setQueryData(["item"], fetched());
    await save();
    queryClient.clear();
    await save();

    expect(saves).toHaveLength(4);
    expect(saves.at(-1)?.clientState.queries).toStrictEqual([]);
  });

  it("doesn't write back what it has just read, but keeps its date fresh", async () => {
    const { queryClient, persister, save, saves } = setUp();
    queryClient.setQueryData(["list"], fetched());
    await save();
    await persister.restoreClient();
    await save(DAY - 1);

    expect(saves).toHaveLength(1);

    await save(DAY);

    expect(saves).toHaveLength(2);
  });

  it("writes again after the copy was removed", async () => {
    const { queryClient, persister, save, saves } = setUp();
    queryClient.setQueryData(["list"], fetched());
    await save();
    await persister.removeClient();
    await save();

    expect(saves).toHaveLength(2);
  });
});
