import type {
  PersistedClient,
  Persister,
} from "@tanstack/react-query-persist-client";

/** Saved again after this long even without a change: the date of a saved copy decides when it is too old. */
const RENEWED_AFTER = 24 * 60 * 60 * 1000;

const answersIn = ({ clientState }: PersistedClient) =>
  clientState.queries.map(({ state }) => state.data);

const isSame = (saved: PersistedClient, next: PersistedClient) => {
  const answers = answersIn(saved);
  const nextAnswers = answersIn(next);
  return (
    next.timestamp - saved.timestamp < RENEWED_AFTER &&
    nextAnswers.length === answers.length &&
    nextAnswers.every((answer, index) => answer === answers[index])
  );
};

/**
 * Every save writes the whole cache again, and every fetch asks for one. Most fetches bring nothing
 * new, and `shareData` then leaves the same objects: those saves are skipped.
 */
export const saveChanges = (persister: Persister): Persister => {
  let saved: PersistedClient | undefined;
  return {
    persistClient: async (client) => {
      if (!saved || !isSame(saved, client)) {
        saved = client;
        await persister.persistClient(client);
      }
    },
    restoreClient: async () => {
      saved = await persister.restoreClient();
      return saved;
    },
    removeClient: async () => {
      saved = undefined;
      await persister.removeClient();
    },
  };
};
