import { countOf } from "@rebots/client/format";
import { READ_ANSWERS_MESSAGE, WEBHOOK_MESSAGE } from "@rebots/client/install";
import type { SourceDetail } from "@rebots/client/types";
import { isWebhookUrl } from "@rebots/client/webhook";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Keyboard } from "react-native";

import { Button } from "@/components/ui/button";
import { confirm } from "@/components/ui/confirm";
import { CopyBlock } from "@/components/ui/copy-block";
import { Group, GroupRow } from "@/components/ui/group";
import { GroupedField } from "@/components/ui/grouped-field";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/lib/trpc";
import { PausedAlert } from "@/sources/paused-alert";

const check = ({ value }: { value: { url: string; key: string } }) =>
  isWebhookUrl(value.url.trim())
    ? undefined
    : { fields: { url: "Paste the full https:// URL of the webhook" } };

/** The title of a notice is one line on a phone, so the details go under it. */
const tellTest = ({
  ok,
  message,
  requeued,
}: {
  ok: boolean;
  message?: string;
  requeued: number;
}) => {
  if (!ok) {
    haptics.fail();
    toast.error({ title: "The test failed", description: message });
    return;
  }
  toast.info({
    title: "Test delivered",
    description:
      requeued > 0
        ? `With ${countOf(requeued, "answer", "answers")} that waited.`
        : undefined,
  });
};

const useWebhook = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const options = {
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: trpc.sources.pathKey() }),
    onError: (error: { message: string }) => {
      haptics.fail();
      toast.error({ title: error.message });
    },
  };
  return {
    save: useMutation(trpc.sources.updateReply.mutationOptions(options)),
    test: useMutation(trpc.sources.testReply.mutationOptions(options)),
  };
};

export type WebhookSource = Pick<
  SourceDetail,
  "id" | "replyUrl" | "replyDisabledAt" | "replyDisabledReason"
> & { hasReplySecret: boolean };

export const TurnOn = ({
  source,
  label,
}: {
  source: WebhookSource;
  label: string;
}) => {
  const { save } = useWebhook();
  const form = useForm({
    defaultValues: { url: source.replyUrl ?? "", key: "" },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: check },
    onSubmitInvalid: () => haptics.fail(),
    onSubmit: async ({ value }) => {
      Keyboard.dismiss();
      const saved = await save
        .mutateAsync({
          id: source.id,
          replyUrl: value.url.trim(),
          replySecret: value.key.trim() || undefined,
        })
        .catch(() => null);
      if (saved?.test) {
        // The alert above the fields says why it failed.
        tellTest({
          ...saved.test,
          message: saved.test.ok ? saved.test.message : undefined,
          requeued: saved.requeued,
        });
      }
    },
  });

  return (
    <>
      <form.Field name="url">
        {(field) => (
          <GroupedField
            label="Webhook URL"
            error={field.state.meta.errors[0]}
            defaultValue={field.state.value}
            autoCapitalize="none"
            autoCorrect={false}
            inputMode="url"
            placeholder="https://…"
            onBlur={field.handleBlur}
            onChangeText={field.handleChange}
          />
        )}
      </form.Field>

      <form.Subscribe
        selector={({ values }) =>
          source.hasReplySecret && values.url.trim() === source.replyUrl
        }
      >
        {(isKeySaved) => (
          <form.Field name="key">
            {(field) => (
              <GroupedField
                label="Key"
                help={
                  isKeySaved
                    ? "Leave it empty to keep the saved one."
                    : "Leave it empty if there is none."
                }
                defaultValue={field.state.value}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                onBlur={field.handleBlur}
                onChangeText={field.handleChange}
              />
            )}
          </form.Field>
        )}
      </form.Subscribe>

      <Button
        size="lg"
        isDisabled={save.isPending}
        onPress={() => {
          form.handleSubmit();
        }}
      >
        {save.isPending ? "Testing…" : label}
      </Button>
    </>
  );
};

/** Forgets the URL and the key, so it says "Remove" and not "Turn off". */
const RemoveRow = ({ source }: { source: SourceDetail }) => {
  const { save } = useWebhook();
  return (
    <GroupRow
      tone="danger"
      title={save.isPending ? "Removing…" : "Remove webhook"}
      isDisabled={save.isPending}
      onPress={() =>
        confirm({
          title: "Remove this webhook?",
          message: `Your bot then gets your answers when you tell it “${READ_ANSWERS_MESSAGE}” To set it up again, you paste the URL and the key again.`,
          cancel: "Keep it",
          action: "Remove webhook",
          isDestructive: true,
          onConfirm: () => save.mutate({ id: source.id, replyUrl: null }),
        })
      }
    />
  );
};

const TurnedOn = ({ source, url }: { source: SourceDetail; url: string }) => {
  const { test } = useWebhook();
  return (
    <>
      <Group>
        <GroupRow
          title="On"
          description={`Each answer goes at once to ${new URL(url).host}`}
        />
        <GroupRow
          title={test.isPending ? "Sending…" : "Send a test"}
          isDisabled={test.isPending}
          onPress={() =>
            test.mutate({ id: source.id }, { onSuccess: tellTest })
          }
        />
      </Group>
      <Group>
        <RemoveRow source={source} />
      </Group>
    </>
  );
};

/** The webhook that takes each answer to the bot: none, on, or paused until the webhook takes a test. */
export const WebhookForm = ({ source }: { source: SourceDetail }) => {
  if (source.replyUrl && !source.replyDisabledAt) {
    return <TurnedOn source={source} url={source.replyUrl} />;
  }
  return (
    <>
      {source.replyUrl ? (
        <PausedAlert source={source} />
      ) : (
        <CopyBlock
          label="Send this message to your bot"
          name="message"
          value={WEBHOOK_MESSAGE}
          isMessage
          help="It tells you where to find the URL and the key."
        />
      )}
      {/* Native fields keep their text: another URL starts them over. */}
      <TurnOn
        key={source.replyUrl}
        source={source}
        label={source.replyUrl ? "Turn on again" : "Turn on"}
      />
      {source.replyUrl ? (
        <Group>
          <RemoveRow source={source} />
        </Group>
      ) : null}
    </>
  );
};
