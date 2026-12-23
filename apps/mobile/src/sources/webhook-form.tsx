import { TOOLS } from "@rebots/api/inbox/tools";
import { countOf } from "@rebots/client/format";
import type { SourceDetail } from "@rebots/client/types";
import { REPLY_AUTH_FORMATS } from "@rebots/db/inbox-types";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Keyboard, Text, View } from "react-native";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Group, GroupRow } from "@/components/ui/group";
import { GroupedField } from "@/components/ui/grouped-field";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/lib/trpc";

import { AUTH_HELP } from "./instructions";

type Mode = "webhook" | "pull";

// The rules of the web's form, in apps/web/src/components/sources/reply-webhook-form.tsx.
const schema = z
  .object({
    mode: z.enum(["webhook", "pull"]),
    replyUrl: z.string().trim(),
    replyAuth: z.enum(REPLY_AUTH_FORMATS),
    replySecret: z.string().trim(),
    keepSecret: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.mode === "pull") {
      return;
    }
    if (!z.url({ protocol: /^https?$/u }).safeParse(value.replyUrl).success) {
      ctx.addIssue({
        code: "custom",
        path: ["replyUrl"],
        message: "Paste the full https:// URL of the webhook",
      });
    }
    if (
      value.replyAuth !== "none" &&
      !value.keepSecret &&
      value.replySecret.length === 0
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["replySecret"],
        message: "This auth format needs a secret",
      });
    }
  });

const savedMessage = (webhook: boolean, requeued: number) => {
  if (requeued > 0) {
    return `Re-sent ${countOf(requeued, "answer", "answers")} that hadn't arrived`;
  }
  return webhook ? "Webhook saved" : "Saved. Bots pull their answers.";
};

/** Nothing for a format without a secret, and `undefined` to keep the stored one. */
const secretToSend = (value: z.infer<typeof schema>) => {
  if (value.mode === "pull" || value.replyAuth === "none") {
    return null;
  }
  const secret = value.replySecret.trim();
  return !secret && value.keepSecret ? undefined : secret;
};

const TestWebhook = ({
  sourceId,
  isDisabled,
}: {
  sourceId: string;
  isDisabled: boolean;
}) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const test = useMutation(
    trpc.sources.testReply.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: trpc.sources.get.queryKey({ id: sourceId }),
        });
      },
      onError: (error) => toast.error({ title: error.message }),
    })
  );
  return (
    <View className="gap-2">
      <Button
        variant="secondary"
        size="lg"
        isDisabled={isDisabled || test.isPending}
        onPress={() => test.mutate({ id: sourceId })}
      >
        {test.isPending ? "Sending…" : "Send a test event"}
      </Button>
      {test.data ? (
        <View accessibilityLiveRegion="polite" className="gap-1 px-4">
          <Text
            className={
              test.data.ok
                ? "text-success text-sm font-normal"
                : "text-danger text-sm font-normal"
            }
          >
            {test.data.message}
          </Text>
          {test.data.responseSnippet ? (
            <Text className="text-muted text-sm font-normal">
              {test.data.responseSnippet}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

/** How answers reach the bots. Its fields only make sense together, so they have a Save. */
export const WebhookForm = ({ source }: { source: SourceDetail }) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const save = useMutation(trpc.sources.updateReply.mutationOptions());
  // Text fields keep their own text: a new key empties the secret once it is stored.
  const [saves, setSaves] = useState(0);
  const mode: Mode = source.replyUrl ? "webhook" : "pull";

  // Saving starts a paused webhook again, even with nothing changed.
  const isPaused = source.replyDisabledAt !== null;

  const form = useForm({
    defaultValues: {
      mode,
      replyUrl: source.replyUrl ?? "",
      replyAuth: source.replyAuth,
      replySecret: "",
      keepSecret: source.hasReplySecret,
    },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: schema },
    onSubmitInvalid: () => haptics.fail(),
    onSubmit: async ({ value }) => {
      Keyboard.dismiss();
      const isWebhook = value.mode === "webhook";
      try {
        const saved = await save.mutateAsync({
          id: source.id,
          replyUrl: isWebhook ? value.replyUrl.trim() : null,
          replyAuth: value.replyAuth,
          replySecret: secretToSend(value),
        });
        toast.info({ title: savedMessage(isWebhook, saved.requeued) });
        await queryClient.invalidateQueries({
          queryKey: trpc.sources.pathKey(),
        });
        form.reset({
          ...value,
          replySecret: "",
          keepSecret: saved.hasReplySecret,
        });
        setSaves((count) => count + 1);
      } catch (error) {
        haptics.fail();
        toast.error({
          title: "The webhook wasn't saved",
          description: error instanceof Error ? error.message : undefined,
        });
      }
    },
  });

  return (
    <>
      <form.Field name="mode">
        {(field) => (
          <Group title="How should answers reach your bots?">
            <GroupRow
              kind="radio"
              title="Send them to a webhook"
              description="A routine on the platform wakes on each answer."
              isSelected={field.state.value === "webhook"}
              accessory={field.state.value === "webhook" ? "check" : undefined}
              onPress={() => field.handleChange("webhook")}
            />
            <GroupRow
              kind="radio"
              title="Bots pick them up"
              description={`Bots call ${TOOLS.listAnswers} when they run. Nothing to expose.`}
              isSelected={field.state.value === "pull"}
              accessory={field.state.value === "pull" ? "check" : undefined}
              onPress={() => field.handleChange("pull")}
            />
          </Group>
        )}
      </form.Field>

      <form.Subscribe
        selector={({ values }) => [values.mode, values.replyAuth] as const}
      >
        {([shownMode, replyAuth]) =>
          shownMode === "webhook" ? (
            <>
              <form.Field name="replyUrl">
                {(field) => (
                  <GroupedField
                    label="Webhook URL"
                    help="Create a routine on the platform that wakes on a webhook (call it “inbox answers”) and paste its URL."
                    error={field.state.meta.errors[0]?.message}
                    defaultValue={field.state.value}
                    autoCapitalize="none"
                    autoCorrect={false}
                    inputMode="url"
                    placeholder="https://example.com/hooks/answers"
                    onBlur={field.handleBlur}
                    onChangeText={field.handleChange}
                  />
                )}
              </form.Field>

              <form.Field name="replyAuth">
                {(field) => (
                  <Group
                    title="How the webhook checks the sender"
                    footer={AUTH_HELP[field.state.value].help}
                  >
                    {REPLY_AUTH_FORMATS.map((format) => (
                      <GroupRow
                        key={format}
                        kind="radio"
                        title={AUTH_HELP[format].label}
                        isSelected={format === field.state.value}
                        accessory={
                          format === field.state.value ? "check" : undefined
                        }
                        onPress={() => field.handleChange(format)}
                      />
                    ))}
                  </Group>
                )}
              </form.Field>

              {replyAuth === "none" ? null : (
                <form.Field name="replySecret">
                  {(field) => (
                    <GroupedField
                      key={saves}
                      label={AUTH_HELP[replyAuth].secretLabel}
                      help="Stored encrypted. The inbox never shows it again."
                      error={field.state.meta.errors[0]?.message}
                      defaultValue={field.state.value}
                      secureTextEntry
                      autoCapitalize="none"
                      autoCorrect={false}
                      placeholder={
                        source.hasReplySecret
                          ? "Saved. Paste a new one to replace it."
                          : undefined
                      }
                      onBlur={field.handleBlur}
                      onChangeText={field.handleChange}
                    />
                  )}
                </form.Field>
              )}
            </>
          ) : null
        }
      </form.Subscribe>

      <form.Subscribe
        selector={(state) =>
          [state.isSubmitting, !state.isDefaultValue] as const
        }
      >
        {([isSubmitting, isUnsaved]) => (
          <View className="gap-3">
            <Button
              size="lg"
              variant={isUnsaved || isPaused ? "default" : "secondary"}
              isDisabled={isSubmitting}
              onPress={() => {
                form.handleSubmit();
              }}
            >
              {isSubmitting ? "Saving…" : "Save"}
            </Button>
            {source.replyUrl ? (
              <TestWebhook
                key={saves}
                sourceId={source.id}
                isDisabled={isUnsaved || isSubmitting}
              />
            ) : null}
          </View>
        )}
      </form.Subscribe>
    </>
  );
};
