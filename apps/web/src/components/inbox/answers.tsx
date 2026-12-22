import {
  Ballot,
  BallotChoice,
  BallotItem,
  BallotLabel,
  BallotReply,
  BallotReplyInput,
  BallotReplyLabel,
} from "@rebots/ui/components/ballot";
import { Button } from "@rebots/ui/components/button";
import { FieldError } from "@rebots/ui/components/field";
import { Kbd, KbdGroup } from "@rebots/ui/components/kbd";
import { cn } from "@rebots/ui/lib/utils";
import { useForm, useStore } from "@tanstack/react-form";
import { ArrowUpRightIcon } from "lucide-react";
import type { Ref } from "react";
import { z } from "zod";

import { countdown, dueUrgency, shortTime } from "@/lib/format";
import { useModKey } from "@/lib/use-mod-key";
import { useNow } from "@/lib/use-now";

import { targetOf, unsentReplies } from "./triage";
import type { Triage } from "./triage";
import type { ItemDetailData } from "./types";

const replySchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Write something first")
    .max(4000, "Keep it under 4,000 characters"),
});

const CHOICE_VARIANT = {
  primary: "suggested",
  danger: "danger",
  default: "default",
} as const;

const DUE_CLASS = {
  overdue: "text-destructive",
  soon: "text-warning",
  later: "text-muted-foreground",
} as const;

const Deadline = ({
  item,
  applies,
}: {
  item: ItemDetailData;
  /** The deadline picks an answer, and this is shown on that answer's row. */
  applies: boolean;
}) => {
  const now = useNow(30_000);
  if (!item.expiresAt) {
    return null;
  }
  const left = item.expiresAt.getTime() - now;
  const when = left > 0 ? `in ${countdown(left)}` : "now";
  const at = shortTime(item.expiresAt);
  return (
    <span
      title={applies ? at : undefined}
      className={cn(
        "text-xs font-normal tabular-nums",
        DUE_CLASS[dueUrgency(item.expiresAt, now)]
      )}
    >
      {applies
        ? `Applies ${when}`
        : `Expires ${when}, at ${at}. ${item.bot} is told there was no answer.`}
    </span>
  );
};

/** Every way to answer an ask, as one numbered list. Writing back is its last line. */
export const Answers = ({
  item,
  triage,
  replyRef,
}: {
  item: ItemDetailData;
  triage: Triage;
  replyRef: Ref<HTMLTextAreaElement>;
}) => {
  const modKey = useModKey();
  const form = useForm({
    defaultValues: { text: unsentReplies.get(item.id) ?? "" },
    validators: { onSubmit: replySchema },
    onSubmit: async ({ value, formApi }) => {
      await triage.answer(targetOf(item), null, value.text.trim());
      formApi.reset();
    },
  });
  const written = useStore(
    form.store,
    (state) => state.values.text.trim().length > 0
  );
  const submitting = useStore(form.store, (state) => state.isSubmitting);

  const choices =
    item.kind === "todo" && item.actions.length === 0
      ? [
          {
            id: "done",
            label: "Done",
            style: "primary" as const,
            shortcut: "E",
            handleChoose: () => triage.markDone(targetOf(item)),
          },
        ]
      : item.actions.map((action, index) => ({
          ...action,
          shortcut: String(index + 1),
          handleChoose: () => triage.answer(targetOf(item), action.id, null),
        }));
  const hasDefault = item.actions.some(({ id }) => id === item.defaultAction);

  return (
    <section
      aria-label="Your answer"
      data-slot="item-answer"
      className="flex flex-col items-start gap-2"
    >
      {hasDefault ? null : <Deadline item={item} applies={false} />}
      {choices.length > 0 || item.allowText ? (
        <Ballot>
          {choices.map((choice) => {
            // A written reply takes the yellow: one main action at a time.
            const outdone = written && choice.style === "primary";
            return (
              <BallotItem key={choice.id}>
                <BallotChoice
                  variant={
                    outdone
                      ? "default"
                      : CHOICE_VARIANT[choice.style ?? "default"]
                  }
                  disabled={triage.busy}
                  onClick={choice.handleChoose}
                >
                  <Kbd>{choice.shortcut}</Kbd>
                  <BallotLabel>{choice.label}</BallotLabel>
                  {choice.id === item.defaultAction ? (
                    <Deadline item={item} applies />
                  ) : null}
                </BallotChoice>
              </BallotItem>
            );
          })}
          {item.allowText ? (
            <BallotItem>
              <BallotReply
                onSubmit={(event) => {
                  event.preventDefault();
                  form.handleSubmit();
                }}
              >
                <BallotReplyLabel htmlFor="reply">
                  <Kbd aria-hidden>R</Kbd>
                  <span>
                    Reply<span className="sr-only"> to {item.bot}</span>
                  </span>
                </BallotReplyLabel>
                <form.Field name="text">
                  {(field) => (
                    <>
                      <BallotReplyInput
                        ref={replyRef}
                        id="reply"
                        name={field.name}
                        value={field.state.value}
                        disabled={triage.busy}
                        placeholder="in your own words…"
                        aria-invalid={
                          field.state.meta.errors.length > 0 || undefined
                        }
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (
                            event.key === "Enter" &&
                            (event.metaKey || event.ctrlKey)
                          ) {
                            event.preventDefault();
                            form.handleSubmit();
                          }
                          if (event.key === "Escape") {
                            // Leaving the field is all Escape does here: the inbox's own Escape,
                            // which closes the item, must not hear it.
                            event.stopPropagation();
                            event.currentTarget.blur();
                          }
                        }}
                      />
                      <FieldError
                        errors={field.state.meta.errors}
                        className="order-last w-full"
                      />
                    </>
                  )}
                </form.Field>
                {written ? (
                  <Button
                    type="submit"
                    className="ms-auto -me-1"
                    disabled={triage.busy || submitting}
                  >
                    Send
                    <KbdGroup>
                      <Kbd>{modKey}</Kbd>
                      <Kbd>↵</Kbd>
                    </KbdGroup>
                  </Button>
                ) : null}
              </BallotReply>
            </BallotItem>
          ) : null}
        </Ballot>
      ) : null}
      {item.openUrl ? (
        <Button
          size="sm"
          variant="ghost"
          className="-ms-3"
          render={
            <a
              href={item.openUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open in ${item.source.name}`}
            />
          }
        >
          Open in {item.source.name}
          <ArrowUpRightIcon data-icon="inline-end" />
          <Kbd>O</Kbd>
        </Button>
      ) : null}
    </section>
  );
};
