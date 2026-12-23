import type { AppRouter } from "@rebots/api/routers/index";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import { useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { GroupedField } from "@/components/ui/grouped-field";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/lib/trpc";
import { useOptimisticSave } from "@/lib/use-optimistic-save";
import { useSaveOnLeave, useSavedText } from "@/lib/use-saved-text";

type NtfySettings = inferRouterOutputs<AppRouter>["settings"]["get"];

// The rules of the web's form, in apps/web/src/routes/_auth/settings.tsx.
const ntfySchema = z.object({
  ntfyServer: z.url({
    protocol: /^https?$/u,
    error: "Enter the server's https:// URL",
  }),
  ntfyTopic: z
    .string()
    .trim()
    .regex(/^[\w-]{0,64}$/u, "Letters, digits, '_' and '-' only"),
});

const NTFY_SCOPE = "ntfy-settings";

/** Each field saves itself when it is left. */
export const NtfyForm = ({ saved }: { saved: NtfySettings }) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const settingsKey = trpc.settings.get.queryKey();
  const server = useSavedText(saved.ntfyServer);
  const topic = useSavedText(saved.ntfyTopic ?? "");
  const [errors, setErrors] = useState<{
    ntfyServer?: string[];
    ntfyTopic?: string[];
  }>({});

  const save = useMutation(
    trpc.settings.update.mutationOptions(
      useOptimisticSave<NtfySettings>({
        mutationKey: trpc.settings.update.mutationKey(),
        scope: NTFY_SCOPE,
        queryKeys: [settingsKey],
        read: () => queryClient.getQueryData(settingsKey),
        show: (values) => queryClient.setQueryData(settingsKey, values),
        retry: (values) => save.mutate(values),
      })
    )
  );
  const test = useMutation(
    trpc.settings.testNotification.mutationOptions({
      // After a save that leaving a field for this button has just started.
      scope: { id: NTFY_SCOPE },
      onSuccess: () => toast.info({ title: "Sent. Check the ntfy app." }),
      onError: (error) => toast.error({ title: error.message }),
    })
  );

  const commit = () => {
    const parsed = ntfySchema.safeParse({
      ntfyServer: server.read().trim(),
      ntfyTopic: topic.read(),
    });
    setErrors(parsed.success ? {} : z.flattenError(parsed.error).fieldErrors);
    if (!parsed.success) {
      return;
    }
    const next = {
      ntfyServer: parsed.data.ntfyServer,
      ntfyTopic: parsed.data.ntfyTopic || null,
    };
    if (
      next.ntfyServer !== saved.ntfyServer ||
      next.ntfyTopic !== saved.ntfyTopic
    ) {
      save.mutate(next);
    }
  };
  useSaveOnLeave(commit);

  return (
    <>
      <GroupedField
        key={`server ${server.fieldKey}`}
        {...server.inputProps}
        label="Server"
        error={errors.ntfyServer?.[0]}
        autoCapitalize="none"
        autoCorrect={false}
        inputMode="url"
        placeholder="https://ntfy.sh"
        onBlur={commit}
      />
      <GroupedField
        key={`topic ${topic.fieldKey}`}
        {...topic.inputProps}
        label="Topic"
        help="Leave empty to turn ntfy off."
        error={errors.ntfyTopic?.[0]}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="rebots-7f3k2q9x"
        onBlur={commit}
      />
      <Button
        size="lg"
        variant="secondary"
        isDisabled={test.isPending || !saved.ntfyTopic}
        onPress={() => test.mutate()}
      >
        {test.isPending ? "Sending…" : "Send a test"}
      </Button>
    </>
  );
};
