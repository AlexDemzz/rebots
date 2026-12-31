import { Description } from "heroui-native/description";
import { FieldError } from "heroui-native/field-error";
import { InputOTP } from "heroui-native/input-otp";
import type { InputOTPRef } from "heroui-native/input-otp";
import { Label } from "heroui-native/label";
import { TextField } from "heroui-native/text-field";
import { cn } from "heroui-native/utils";
import { useState } from "react";
import type { ReactNode, Ref } from "react";

import { useNow } from "@/lib/use-now";

import { Button } from "./button";

const CODE_LENGTH = 6;
const SLOTS = Array.from({ length: CODE_LENGTH }, (_, index) => index);
const RESEND_AFTER_SECONDS = 30;

const CODE_INPUT = {
  // The field keeps its own text: one sent back late would erase the digits typed since.
  value: undefined,
  autoFocus: true,
  autoComplete: "one-time-code",
  textContentType: "oneTimeCode",
  // Android's drop under the cursor belongs to the invisible field, not to the box that is active.
  selectionHandleColor: "transparent",
} as const;

/** HeroUI's own drops what is typed faster than it renders, because it takes it for a broken paste. */
const digitsOf = (text: string) => text.replaceAll(/\D/gu, "");

const CODE = /^\d{6}$/u;

export const checkCode = ({ value }: { value: { code: string } }) =>
  CODE.test(value.code)
    ? undefined
    : { fields: { code: `Enter the ${CODE_LENGTH} digits from the email` } };

/** The code of an email. Calls `onComplete` with its last digit. */
export const CodeField = ({
  ref,
  value,
  onChange,
  onComplete,
  description,
  error,
  isGrouped = false,
}: {
  /** To clear it: the field keeps its own text. */
  ref: Ref<InputOTPRef>;
  value: string;
  onChange: (value: string) => void;
  onComplete: () => void;
  description: ReactNode;
  error?: string | null;
  /** In a `GroupedForm`, white and with its words set in, as a `GroupedField`. */
  isGrouped?: boolean;
}) => (
  <TextField isInvalid={Boolean(error)}>
    <Label>
      <Label.Text
        className={cn(isGrouped && "text-muted px-4 text-sm font-medium")}
      >
        Code
      </Label.Text>
    </Label>
    <InputOTP
      ref={ref}
      maxLength={CODE_LENGTH}
      inputMode="numeric"
      pasteTransformer={digitsOf}
      textInputProps={CODE_INPUT}
      value={value}
      onChange={onChange}
      onComplete={onComplete}
    >
      <InputOTP.Group className="w-full">
        {SLOTS.map((index) => (
          <InputOTP.Slot
            key={index}
            index={index}
            className={cn("flex-1", isGrouped && "bg-surface")}
          />
        ))}
      </InputOTP.Group>
    </InputOTP>
    <Description className={cn(isGrouped && "px-4")}>{description}</Description>
    <FieldError className={cn(isGrouped && "px-4")}>{error}</FieldError>
  </TextField>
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
      variant="secondary"
      size="lg"
      className="flex-1"
      isDisabled={left > 0}
      onPress={async () => {
        if (await onResend()) {
          setSentAt(Date.now());
        }
      }}
    >
      <Button.Label>
        {left > 0 ? `Resend in ${left}s` : "Resend code"}
      </Button.Label>
    </Button>
  );
};
