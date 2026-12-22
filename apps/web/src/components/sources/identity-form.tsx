import type { SourceIdentity } from "@rebots/db/inbox-types";
import { Button } from "@rebots/ui/components/button";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { toast } from "@/lib/toast";
import { useTRPC } from "@/utils/trpc";

import { IdentityFields } from "./identity-fields";

/** Changes the platform and name of a source that already exists. */
export const IdentityForm = ({
  source,
}: {
  source: SourceIdentity & { id: string };
}) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<SourceIdentity>({
    name: source.name,
    logo: source.logo,
  });
  const name = draft.name.trim() || source.name;
  const unsaved = name !== source.name || draft.logo !== source.logo;
  const save = useMutation(
    trpc.sources.updateIdentity.mutationOptions({
      onSuccess: async (saved) => {
        setDraft({ name: saved.name, logo: saved.logo });
        // The inbox shows the name and logo on each of the source's items.
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: trpc.sources.pathKey() }),
          queryClient.invalidateQueries({ queryKey: trpc.inbox.pathKey() }),
        ]);
        toast.success("Saved");
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({ id: source.id, name, logo: draft.logo });
      }}
    >
      <IdentityFields
        value={draft}
        onChange={setDraft}
        fallbackName={source.name}
      />
      <Button
        type="submit"
        variant={unsaved ? "default" : "secondary"}
        className="self-start"
        disabled={save.isPending}
      >
        {save.isPending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
};
