import type { SourceIdentity } from "@rebots/db/inbox-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useDraft } from "@/lib/use-draft";
import { useOptimisticSave } from "@/lib/use-optimistic-save";
import { useTRPC } from "@/utils/trpc";

import { IdentityFields } from "./identity-fields";

type IdentifiedSource = SourceIdentity & { id: string };

const useSaveIdentity = (id: string) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const listKey = trpc.sources.list.queryKey();
  const sourceKey = trpc.sources.get.queryKey({ id });

  const save = useMutation(
    trpc.sources.updateIdentity.mutationOptions(
      useOptimisticSave<IdentifiedSource>({
        mutationKey: trpc.sources.updateIdentity.mutationKey(),
        scope: `source-identity-${id}`,
        queryKeys: [listKey, sourceKey],
        // The inbox shows the name and logo on each of the source's items.
        staleKeys: [trpc.sources.pathKey(), trpc.inbox.pathKey()],
        read: () => {
          const source = queryClient.getQueryData(sourceKey);
          return source && { id, name: source.name, logo: source.logo };
        },
        show: ({ name, logo }) => {
          queryClient.setQueryData(
            sourceKey,
            (source) => source && { ...source, name, logo }
          );
          queryClient.setQueryData(listKey, (sources) =>
            sources?.map((source) =>
              source.id === id ? { ...source, name, logo } : source
            )
          );
        },
        retry: (values) => save.mutate(values),
      })
    )
  );
  return save.mutate;
};

/** The platform and name of a source that already exists. Each change saves itself. */
export const IdentityForm = ({ source }: { source: IdentifiedSource }) => {
  const save = useSaveIdentity(source.id);
  const [name, setName] = useDraft(source.name);

  const commit = (next: SourceIdentity) => {
    // A source always has a name: an emptied field gets the old one back.
    const kept = next.name.trim() || source.name;
    setName(kept);
    if (kept !== source.name || next.logo !== source.logo) {
      save({ id: source.id, name: kept, logo: next.logo });
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        commit({ name, logo: source.logo });
      }}
    >
      <IdentityFields
        value={{ name, logo: source.logo }}
        onChange={(next) => setName(next.name)}
        onCommit={commit}
        fallbackName={source.name}
        labels="legend"
      />
    </form>
  );
};
