import { Button } from "@rebots/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@rebots/ui/components/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@rebots/ui/components/input-otp";
import { useState } from "react";
import type { ReactNode } from "react";
import { z } from "zod";

import { useNow } from "@/lib/use-now";

const CODE_LENGTH = 6;
const RESEND_AFTER_SECONDS = 30;

export const codeSchema = z.object({
  code: z
    .string()
    .regex(/^\d{6}$/u, `Enter the ${CODE_LENGTH} digits from the email`),
});

/** The code of an email. Calls `onComplete` with its last digit. */
export const CodeField = ({
  value,
  onChange,
  onComplete,
  description,
  errors,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete: () => void;
  description: ReactNode;
  errors: ({ message?: string } | undefined)[];
}) => (
  <Field data-invalid={errors.length > 0 || undefined}>
    <FieldLabel htmlFor="code">Code</FieldLabel>
    <InputOTP
      id="code"
      name="code"
      maxLength={CODE_LENGTH}
      pattern="digits"
      autoComplete="one-time-code"
      autoFocus
      value={value}
      onValueChange={(next) => {
        onChange(next);
        if (next.length === CODE_LENGTH) {
          onComplete();
        }
      }}
    >
      <InputOTPGroup className="w-full">
        {Array.from({ length: CODE_LENGTH }, (_, index) => (
          <InputOTPSlot
            key={`slot-${index}`}
            index={index}
            className="flex-1"
          />
        ))}
      </InputOTPGroup>
    </InputOTP>
    <FieldDescription>{description}</FieldDescription>
    <FieldError errors={errors} />
  </Field>
);

/** Waits a little after each code that left. `onResend` says whether one did. */
export const ResendButton = ({
  onResend,
}: {
  onResend: () => Promise<boolean>;
}) => {
  const [sentAt, setSentAt] = useState(() => Date.now());
  const now = useNow(1000);
  const left = Math.max(
    0,
    RESEND_AFTER_SECONDS - Math.floor((now - sentAt) / 1000)
  );
  return (
    <Button
      type="button"
      variant="secondary"
      size="lg"
      disabled={left > 0}
      onClick={async () => {
        if (await onResend()) {
          setSentAt(Date.now());
        }
      }}
    >
      <span className="tabular-nums">
        {left > 0 ? `Resend in ${left}s` : "Resend code"}
      </span>
    </Button>
  );
};
