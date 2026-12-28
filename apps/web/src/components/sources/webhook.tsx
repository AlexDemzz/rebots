import { READ_ANSWERS_MESSAGE, WEBHOOK_MESSAGE } from "@rebots/client/install";
import type { SourceDetail } from "@rebots/client/types";
import { isWebhookUrl, testLine } from "@rebots/client/webhook";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@rebots/ui/components/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@rebots/ui/components/alert-dialog";
import { Button } from "@rebots/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@rebots/ui/components/field";
import { Input } from "@rebots/ui/components/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@rebots/ui/components/item";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { TriangleAlertIcon } from "lucide-react";
import { useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import { z } from "zod";

import { MessageLine } from "@/components/connect/message-line";
import { useTrackModal } from "@/lib/modal-open";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/utils/trpc";

export type WebhookSource = Pick<
  SourceDetail,
  "id" | "replyUrl" | "replyDisabledAt" | "replyDisabledReason"
> & { hasReplySecret: boolean };

const webhookSchema = z.object({
  url: z
    .string()
    .trim()
    .refine(isWebhookUrl, "Paste the full https:// URL of the webhook"),
  key: z.string(),
});

/** The alert of a paused webhook says why. */
const TEST_FAILED = "The test failed.";

const useWebhook = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const options = {
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: trpc.sources.pathKey() }),
    onError: (error: { message: string }) => {
      toast.error(error.message);
    },
  };
  return {
    save: useMutation(trpc.sources.updateReply.mutationOptions(options)),
    test: useMutation(trpc.sources.testReply.mutationOptions(options)),
  };
};

export const TurnOn = ({
  source,
  onStart,
  onTested,
  label,
  autoFocus,
  fields,
  children,
}: {
  source: WebhookSource;
  label: string;
  autoFocus?: boolean;
  fields?: ComponentProps<typeof Input>["variant"];
  onStart?: () => void;
  onTested?: (message: string) => void;
  children?: ReactNode;
}) => {
  const { save } = useWebhook();
  const urlField = useRef<HTMLInputElement>(null);
  const form = useForm({
    defaultValues: { url: source.replyUrl ?? "", key: "" },
    validators: { onSubmit: webhookSchema },
    onSubmitInvalid: () => urlField.current?.focus(),
    onSubmit: async ({ value }) => {
      onStart?.();
      const saved = await save
        .mutateAsync({
          id: source.id,
          replyUrl: value.url.trim(),
          replySecret: value.key.trim() || undefined,
        })
        .catch(() => null);
      if (saved?.test) {
        onTested?.(
          saved.test.ok
            ? testLine({ ...saved.test, requeued: saved.requeued })
            : TEST_FAILED
        );
      }
    },
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSubmit();
      }}
      className="flex flex-col gap-6"
    >
      <FieldGroup>
        <form.Field name="url">
          {(field) => {
            const invalid = field.state.meta.errors.length > 0 || undefined;
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor="webhook-url">Webhook URL</FieldLabel>
                <Input
                  ref={urlField}
                  id="webhook-url"
                  variant={fields}
                  autoFocus={autoFocus}
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="https://…"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? "webhook-url-error" : undefined}
                />
                <FieldError
                  id="webhook-url-error"
                  errors={field.state.meta.errors}
                />
              </Field>
            );
          }}
        </form.Field>
        <form.Subscribe
          selector={({ values }) =>
            source.hasReplySecret && values.url.trim() === source.replyUrl
          }
        >
          {(isKeySaved) => (
            <form.Field name="key">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor="webhook-key">Key</FieldLabel>
                  <Input
                    id="webhook-key"
                    variant={fields}
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-describedby="webhook-key-help"
                  />
                  <FieldDescription id="webhook-key-help">
                    {isKeySaved
                      ? "Leave it empty to keep the saved one."
                      : "Leave it empty if there is none."}
                  </FieldDescription>
                </Field>
              )}
            </form.Field>
          )}
        </form.Subscribe>
      </FieldGroup>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Testing…" : label}
        </Button>
        {children}
      </div>
    </form>
  );
};

const UNTIL_IT_WORKS = `Until it works, tell your bot “${READ_ANSWERS_MESSAGE}” to give it your answers.`;

export const WebhookPaused = ({
  title = "The webhook is paused",
  reason,
  fix = UNTIL_IT_WORKS,
}: {
  title?: string;
  reason: string | null;
  /** What to do until it works. */
  fix?: string | null;
}) => (
  <Alert variant="destructive">
    <TriangleAlertIcon />
    <AlertTitle>{title}</AlertTitle>
    <AlertDescription>
      {reason ?? "The webhook said it is gone."} {fix}
    </AlertDescription>
  </Alert>
);

/** Forgets the URL and the key, so it says "Remove" and not "Turn off". */
const RemoveWebhook = ({
  source,
  onDone,
  children,
}: {
  source: WebhookSource;
  onDone: (message: string) => void;
  /** The button that asks. */
  children: (ask: () => void) => ReactNode;
}) => {
  const { save } = useWebhook();
  const [open, setOpen] = useState(false);
  useTrackModal(open);
  return (
    <>
      {children(() => setOpen(true))}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this webhook?</AlertDialogTitle>
            <AlertDialogDescription>
              Your bot then gets your answers when you tell it “
              {READ_ANSWERS_MESSAGE}” To set it up again, you paste the URL and
              the key again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={save.isPending}
              onClick={() =>
                save.mutate(
                  { id: source.id, replyUrl: null },
                  {
                    onSuccess: () => {
                      setOpen(false);
                      onDone("Webhook removed.");
                    },
                  }
                )
              }
            >
              Remove webhook
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

/** The webhook that takes each answer to the bot: none, on, or paused until the webhook takes a test. */
export const Webhook = ({ source }: { source: WebhookSource }) => {
  const { test } = useWebhook();
  const status = useRef<HTMLOutputElement>(null);
  const [said, setSaid] = useState("");

  // What was pressed is gone by then, so the focus goes to what came of it.
  const say = (message: string) => {
    setSaid(message);
    status.current?.focus();
  };

  const content = () => {
    if (!source.replyUrl) {
      return (
        <>
          <p className="text-muted-foreground text-sm">
            Get each answer to your bot at once. Send it this message:
          </p>
          <MessageLine value={WEBHOOK_MESSAGE} />
          <p className="text-muted-foreground text-sm">
            It tells you where to find these two:
          </p>
          <TurnOn
            source={source}
            label="Turn on"
            onStart={() => setSaid("")}
            onTested={say}
          />
        </>
      );
    }
    if (source.replyDisabledAt) {
      return (
        <>
          <WebhookPaused reason={source.replyDisabledReason} />
          <TurnOn
            source={source}
            label="Turn on again"
            onStart={() => setSaid("")}
            onTested={say}
          >
            <RemoveWebhook source={source} onDone={say}>
              {(ask) => (
                <Button type="button" variant="secondary" onClick={ask}>
                  Remove webhook
                </Button>
              )}
            </RemoveWebhook>
          </TurnOn>
        </>
      );
    }
    return (
      <Item variant="muted" size="sm">
        {/* The actions go under it once it would be narrower than this. */}
        <ItemContent className="min-w-48">
          <ItemTitle>On</ItemTitle>
          <ItemDescription>
            Each answer goes at once to {new URL(source.replyUrl).host}
          </ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button
            size="sm"
            variant="secondary"
            disabled={test.isPending}
            onClick={() =>
              test.mutate(
                { id: source.id },
                {
                  onSuccess: (result) =>
                    say(
                      result.outcome === "refused"
                        ? TEST_FAILED
                        : testLine(result)
                    ),
                }
              )
            }
          >
            {test.isPending ? "Sending…" : "Send a test"}
          </Button>
          <RemoveWebhook source={source} onDone={say}>
            {(ask) => (
              <Button
                size="sm"
                variant="secondary"
                aria-label="Remove webhook"
                onClick={ask}
              >
                Remove
              </Button>
            )}
          </RemoveWebhook>
        </ItemActions>
      </Item>
    );
  };

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-4">{content()}</div>
      <output ref={status} tabIndex={-1} className="text-sm not-empty:mt-3">
        {said}
      </output>
    </div>
  );
};
