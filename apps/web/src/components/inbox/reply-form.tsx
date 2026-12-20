import { Button } from "@openloops/ui/components/button";
import { Field, FieldError, FieldLabel } from "@openloops/ui/components/field";
import { Kbd, KbdGroup } from "@openloops/ui/components/kbd";
import { Textarea } from "@openloops/ui/components/textarea";
import { useForm } from "@tanstack/react-form";
import type { Ref } from "react";
import { z } from "zod";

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
  disabled,
  onSend,
}: {
  ref?: Ref<HTMLTextAreaElement>;
  bot: string;
  disabled: boolean;
  onSend: (text: string) => Promise<unknown>;
}) => {
  const form = useForm({
    defaultValues: { text: "" },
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
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  form.handleSubmit();
                }
                if (event.key === "Escape") {
                  event.currentTarget.blur();
                }
              }}
              className="[field-sizing:content] max-h-[12lh] min-h-[3lh] resize-none"
            />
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
              <Kbd>⌘</Kbd>
              <Kbd>Enter</Kbd>
            </KbdGroup>
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
};
