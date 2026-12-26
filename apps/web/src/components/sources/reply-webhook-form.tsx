import { HELP_PATH, INSTANT_ANSWERS_ID } from "@rebots/api/inbox/agent-rules";
import { countOf } from "@rebots/client/format";
import { Button } from "@rebots/ui/components/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@rebots/ui/components/field";
import { Input } from "@rebots/ui/components/input";
import { RadioGroup, RadioGroupItem } from "@rebots/ui/components/radio-group";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { z } from "zod";

import { toast } from "@/lib/toast";
import { useTRPC } from "@/utils/trpc";

import { AUTH_HELP } from "./instructions";

const AUTH_FORMATS = ["standard-webhooks", "bearer", "none"] as const;
type AuthFormat = (typeof AUTH_FORMATS)[number];
type Mode = "webhook" | "pull";

const savedMessage = (webhook: boolean, requeued: number) => {
  if (requeued > 0) {
    return `Re-sent ${countOf(requeued, "answer", "answers")} that hadn't arrived`;
  }
  return webhook ? "Webhook saved" : "Saved. Bots pull their answers.";
};

/** A saved secret stays with the address and the format it was entered for. */
const keepsSecret = (
  source: ReplySettings,
  value: { replyUrl: string; replyAuth: AuthFormat }
) =>
  source.hasReplySecret &&
  source.replyUrl === value.replyUrl.trim() &&
  source.replyAuth === value.replyAuth;

const schemaFor = (source: ReplySettings) =>
  z
    .object({
      mode: z.enum(["webhook", "pull"]),
      replyUrl: z.string().trim(),
      replyAuth: z.enum(AUTH_FORMATS),
      replySecret: z.string().trim(),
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
        value.replySecret.length === 0 &&
        !keepsSecret(source, value)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["replySecret"],
          message: source.hasReplySecret
            ? "Enter the secret again: the address or the check changed"
            : "This auth format needs a secret",
        });
      }
    });

const secretToSend = ({
  needsSecret,
  keepStored,
  secret,
}: {
  needsSecret: boolean;
  keepStored: boolean;
  secret: string;
}) => {
  if (!needsSecret) {
    return null;
  }
  return keepStored ? undefined : secret;
};

export interface ReplySettings {
  id: string;
  replyUrl: string | null;
  replyAuth: AuthFormat;
  hasReplySecret: boolean;
}

export const ReplyWebhookForm = ({
  source,
  renderAfter,
}: {
  source: ReplySettings;
  /** `savedAt` changes with each save, to start over what was said of the previous settings. */
  renderAfter?: (state: { unsaved: boolean; savedAt: number }) => ReactNode;
}) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const save = useMutation(
    trpc.sources.updateReply.mutationOptions({
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );

  const form = useForm({
    defaultValues: {
      mode: (source.replyUrl ? "webhook" : "pull") as Mode,
      replyUrl: source.replyUrl ?? "",
      replyAuth: source.replyAuth,
      replySecret: "",
    },
    validators: { onSubmit: schemaFor(source) },
    onSubmit: async ({ value }) => {
      const webhook = value.mode === "webhook";
      const needsSecret = webhook && value.replyAuth !== "none";
      const keepStored =
        value.replySecret.length === 0 && keepsSecret(source, value);
      const saved = await save
        .mutateAsync({
          id: source.id,
          replyUrl: webhook ? value.replyUrl.trim() : null,
          replyAuth: value.replyAuth,
          replySecret: secretToSend({
            needsSecret,
            keepStored,
            secret: value.replySecret,
          }),
        })
        .catch(() => null);
      // Refused: what was typed stays, to be fixed.
      if (!saved) {
        return;
      }
      await queryClient.invalidateQueries({ queryKey: trpc.sources.pathKey() });
      form.reset();
      toast.success(savedMessage(webhook, saved.requeued));
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSubmit();
      }}
      className="flex flex-col gap-6"
    >
      <FieldGroup>
        <form.Field name="mode">
          {(field) => (
            <FieldSet>
              <FieldLegend variant="label">
                How should answers reach your bots?
              </FieldLegend>
              <RadioGroup
                value={field.state.value}
                onValueChange={(value) => field.handleChange(value as Mode)}
              >
                <FieldLabel htmlFor="mode-webhook">
                  <Field orientation="horizontal">
                    <RadioGroupItem
                      value="webhook"
                      id="mode-webhook"
                      aria-labelledby="mode-webhook-title"
                    />
                    <FieldContent>
                      <FieldTitle id="mode-webhook-title">
                        Send them to a webhook
                      </FieldTitle>
                      <FieldDescription>
                        Each answer reaches your bot at once. Set up once, with
                        your bot.
                      </FieldDescription>
                    </FieldContent>
                  </Field>
                </FieldLabel>
                <FieldLabel htmlFor="mode-pull">
                  <Field orientation="horizontal">
                    <RadioGroupItem
                      value="pull"
                      id="mode-pull"
                      aria-labelledby="mode-pull-title"
                    />
                    <FieldContent>
                      <FieldTitle id="mode-pull-title">
                        Bots pick them up
                      </FieldTitle>
                      <FieldDescription>
                        Bots check for them, once a day if they can. Nothing to
                        expose.
                      </FieldDescription>
                    </FieldContent>
                  </Field>
                </FieldLabel>
              </RadioGroup>
            </FieldSet>
          )}
        </form.Field>

        <form.Subscribe
          selector={(state) =>
            [
              state.values.mode,
              state.values.replyAuth,
              keepsSecret(source, state.values),
            ] as const
          }
        >
          {([mode, replyAuth, isSecretKept]) =>
            mode === "webhook" ? (
              <>
                <form.Field name="replyUrl">
                  {(field) => (
                    <Field
                      data-invalid={
                        field.state.meta.errors.length > 0 || undefined
                      }
                    >
                      <FieldLabel htmlFor={field.name}>Webhook URL</FieldLabel>
                      <Input
                        id={field.name}
                        type="url"
                        inputMode="url"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="https://…"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                        aria-invalid={
                          field.state.meta.errors.length > 0 || undefined
                        }
                      />
                      <FieldDescription>
                        The URL of a routine that a webhook starts.{" "}
                        <a
                          href={`${HELP_PATH}#${INSTANT_ANSWERS_ID}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          How to create one
                        </a>
                      </FieldDescription>
                      <FieldError errors={field.state.meta.errors} />
                    </Field>
                  )}
                </form.Field>

                <form.Field name="replyAuth">
                  {(field) => (
                    <FieldSet>
                      <FieldLegend variant="label">
                        How the webhook checks the sender
                      </FieldLegend>
                      <RadioGroup
                        value={field.state.value}
                        onValueChange={(value) =>
                          field.handleChange(value as AuthFormat)
                        }
                      >
                        {AUTH_FORMATS.map((format) => (
                          <FieldLabel key={format} htmlFor={`auth-${format}`}>
                            <Field orientation="horizontal">
                              <RadioGroupItem
                                value={format}
                                id={`auth-${format}`}
                                aria-labelledby={`auth-${format}-title`}
                              />
                              <FieldContent>
                                <FieldTitle id={`auth-${format}-title`}>
                                  {AUTH_HELP[format].label}
                                </FieldTitle>
                                {format === field.state.value ? (
                                  <FieldDescription>
                                    {AUTH_HELP[format].help}
                                  </FieldDescription>
                                ) : null}
                              </FieldContent>
                            </Field>
                          </FieldLabel>
                        ))}
                      </RadioGroup>
                    </FieldSet>
                  )}
                </form.Field>

                {replyAuth === "none" ? null : (
                  <form.Field name="replySecret">
                    {(field) => (
                      <Field
                        data-invalid={
                          field.state.meta.errors.length > 0 || undefined
                        }
                      >
                        <FieldLabel htmlFor={field.name}>
                          {AUTH_HELP[replyAuth].secretLabel}
                        </FieldLabel>
                        <Input
                          id={field.name}
                          type="password"
                          autoComplete="off"
                          spellCheck={false}
                          placeholder={
                            isSecretKept
                              ? "Saved. Paste a new one to replace it."
                              : ""
                          }
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                          aria-invalid={
                            field.state.meta.errors.length > 0 || undefined
                          }
                        />
                        <FieldDescription>
                          Stored encrypted. The inbox never shows it again.
                        </FieldDescription>
                        <FieldError errors={field.state.meta.errors} />
                      </Field>
                    )}
                  </form.Field>
                )}
              </>
            ) : null
          }
        </form.Subscribe>
      </FieldGroup>

      <form.Subscribe
        selector={(state) =>
          [state.isSubmitting, !state.isDefaultValue] as const
        }
      >
        {([isSubmitting, unsaved]) => (
          <>
            <Button
              type="submit"
              variant={unsaved ? "default" : "secondary"}
              className="self-start"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saving…" : "Save"}
            </Button>
            {renderAfter?.({ unsaved, savedAt: save.submittedAt })}
          </>
        )}
      </form.Subscribe>
    </form>
  );
};

export const TestWebhookButton = ({
  sourceId,
  disabled = false,
}: {
  sourceId: string;
  disabled?: boolean;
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
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );
  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="secondary"
        className="self-start"
        disabled={disabled || test.isPending}
        onClick={() => test.mutate({ id: sourceId })}
      >
        {test.isPending ? "Sending…" : "Send a test event"}
      </Button>
      {test.data ? (
        <output
          data-ok={test.data.ok || undefined}
          className="text-destructive data-ok:text-success flex flex-col gap-1 text-sm"
        >
          {test.data.message}
          {test.data.responseSnippet ? (
            <span className="text-muted-foreground font-mono [overflow-wrap:anywhere]">
              {test.data.responseSnippet}
            </span>
          ) : null}
        </output>
      ) : null}
    </div>
  );
};
