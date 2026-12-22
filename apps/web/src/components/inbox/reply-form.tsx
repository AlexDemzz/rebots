import { Button } from "@rebots/ui/components/button";
import { Field, FieldError, FieldLabel } from "@rebots/ui/components/field";
import { Kbd, KbdGroup } from "@rebots/ui/components/kbd";
import { Textarea } from "@rebots/ui/components/textarea";
import { useForm } from "@tanstack/react-form";
import type { Ref } from "react";
import { z } from "zod";

import { useModKey } from "@/lib/use-mod-key";

const replySchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Write something first")
    .max(4000, "Keep it under 4,000 characters"),
});

export const ReplyForm = ({
  ref,
  bot,
  defaultText = "",
  disabled,
  onSend,
}: {
  ref?: Ref<HTMLTextAreaElement>;
  bot: string;
  defaultText?: string;
  disabled: boolean;
  onSend: (text: string) => Promise<unknown>;
}) => {
  const modKey = useModKey();
  const form = useForm({
    defaultValues: { text: defaultText },
    validators: { onSubmit: replySchema },
    onSubmit: async ({ value, formApi }) => {
      await onSend(value.text.trim());
      formApi.reset();
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSubmit();
      }}
      className="flex flex-col gap-2"
    >
      <form.Field name="text">
        {(field) => (
          <Field data-invalid={field.state.meta.errors.length > 0 || undefined}>
            <FieldLabel htmlFor={field.name}>Reply to {bot}</FieldLabel>
            {/* The field's own fill is too faint on a card to mark where it ends. */}
            <div className="ring-foreground/50 flex rounded-2xl ring-1">
              <Textarea
                ref={ref}
                id={field.name}
                name={field.name}
                value={field.state.value}
                disabled={disabled}
                placeholder="Answer in your own words…"
                aria-invalid={field.state.meta.errors.length > 0 || undefined}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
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
                className="[field-sizing:content] max-h-[12lh] min-h-[3lh] resize-none"
              />
            </div>
            <FieldError errors={field.state.meta.errors} />
          </Field>
        )}
      </form.Field>
      <form.Subscribe
        selector={(state) => [state.isSubmitting, state.values.text] as const}
      >
        {([isSubmitting, text]) => (
          <Button
            type="submit"
            variant="secondary"
            className="self-end"
            disabled={disabled || isSubmitting || text.trim().length === 0}
          >
            Send reply
            <KbdGroup className="ms-1">
              <Kbd>{modKey}</Kbd>
              <Kbd>Enter</Kbd>
            </KbdGroup>
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
};
