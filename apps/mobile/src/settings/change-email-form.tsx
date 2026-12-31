import {
  codeRefusalMessage,
  isAddressRefusal,
  refusalMessage,
} from "@rebots/client/email-change";
import { useForm } from "@tanstack/react-form";
import type { InputOTPRef } from "heroui-native/input-otp";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { KeyboardController } from "react-native-keyboard-controller";

import { Button } from "@/components/ui/button";
import { CodeField, ResendButton, checkCode } from "@/components/ui/code-field";
import { GroupedField } from "@/components/ui/grouped-field";
import { authClient } from "@/lib/auth-client";
import { TOO_MANY_CODES, isEmail } from "@/lib/email";

/** Better Auth asks for this code before it writes to a new address. */
const sendCurrentCode = async (email: string) => {
  const { error } = await authClient.emailOtp.sendVerificationOtp({
    email,
    type: "email-verification",
  });
  return {
    refusal: error ? refusalMessage(error) : null,
    // An earlier code still works, so the way to type it stays open.
    hasCode: !error || error.code === TOO_MANY_CODES,
  };
};

const Address = ({ children }: { children: string }) => (
  <Text className="text-foreground font-medium">{children}</Text>
);

const AddressStep = ({
  email,
  newEmail,
  notice,
  onSent,
}: {
  email: string;
  newEmail: string;
  notice: string | null;
  onSent: (newEmail: string, notice: string | null) => void;
}) => {
  const [refusal, setRefusal] = useState(notice);
  const form = useForm({
    defaultValues: { newEmail },
    validators: {
      onSubmit: ({ value }) => {
        if (!isEmail(value.newEmail)) {
          return { fields: { newEmail: "Enter your new email" } };
        }
        return value.newEmail.trim().toLowerCase() === email.toLowerCase()
          ? { fields: { newEmail: "This is your email already" } }
          : undefined;
      },
    },
    onSubmit: async ({ value }) => {
      const sent = await sendCurrentCode(email);
      if (sent.hasCode) {
        onSent(value.newEmail.trim().toLowerCase(), sent.refusal);
        return;
      }
      setRefusal(sent.refusal);
    },
  });

  return (
    <>
      <form.Field name="newEmail">
        {(field) => (
          <GroupedField
            label="New email"
            error={refusal ?? field.state.meta.errors[0]}
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            autoFocus
            defaultValue={newEmail}
            inputMode="email"
            placeholder="you@example.com"
            returnKeyType="send"
            textContentType="emailAddress"
            onBlur={field.handleBlur}
            onChangeText={(text) => {
              setRefusal(null);
              field.handleChange(text);
            }}
            onSubmitEditing={() => {
              form.handleSubmit();
            }}
          />
        )}
      </form.Field>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button
            size="lg"
            isDisabled={isSubmitting}
            onPress={() => {
              form.handleSubmit();
            }}
          >
            {isSubmitting ? "Sending…" : "Continue"}
          </Button>
        )}
      </form.Subscribe>
    </>
  );
};

/**
 * One code to type. `onCode` answers with what to say when it is refused. Both codes share one
 * mounted field: a new one would close a phone's keyboard between them.
 */
const CodeStep = ({
  notice = null,
  description,
  action,
  onCode,
  onAccepted,
  onResend,
  onRestart,
}: {
  notice?: string | null;
  description: ReactNode;
  action: { label: string; pending: string };
  onCode: (code: string) => Promise<string | null>;
  /** The way out, after the last code. */
  onAccepted?: () => Promise<void>;
  onResend?: () => Promise<string | null>;
  /** For a code that can't be sent again: the one before it is used up. */
  onRestart?: () => void;
}) => {
  const [refusal, setRefusal] = useState(notice);
  const input = useRef<InputOTPRef>(null);
  const form = useForm({
    defaultValues: { code: "" },
    validators: { onSubmit: checkCode },
    onSubmit: async ({ value }) => {
      const refused = await onCode(value.code);
      if (refused === null && onAccepted) {
        await onAccepted();
        return;
      }
      setRefusal(refused);
      // This also opens the keyboard again, so not on the way out.
      input.current?.clear();
    },
  });

  return (
    <>
      <form.Field name="code">
        {(field) => (
          <CodeField
            ref={input}
            isGrouped
            value={field.state.value}
            onChange={(value) => {
              // A wrong code is cleared, and the reason must outlive it.
              if (value) {
                setRefusal(null);
              }
              field.handleChange(value);
            }}
            onComplete={() => {
              form.handleSubmit();
            }}
            description={description}
            error={refusal ?? field.state.meta.errors[0]}
          />
        )}
      </form.Field>
      <View className="flex-row gap-3">
        {onResend ? (
          <ResendButton
            onResend={async () => {
              const refused = await onResend();
              setRefusal(refused);
              return refused === null;
            }}
          />
        ) : null}
        {onRestart ? (
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button
                variant="secondary"
                size="lg"
                className="flex-1"
                isDisabled={isSubmitting}
                onPress={onRestart}
              >
                Start again
              </Button>
            )}
          </form.Subscribe>
        ) : null}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button
              size="lg"
              className="flex-1"
              isDisabled={isSubmitting}
              onPress={() => {
                form.handleSubmit();
              }}
            >
              {isSubmitting ? action.pending : action.label}
            </Button>
          )}
        </form.Subscribe>
      </View>
    </>
  );
};

interface Progress {
  step: "address" | "current" | "new";
  newEmail: string;
  notice: string | null;
}

/** Better Auth's change of address: a code from the current one, then a code from the new one. */
export const ChangeEmailForm = ({
  email,
  onChanged,
}: {
  email: string;
  onChanged: () => void;
}) => {
  const [progress, setProgress] = useState<Progress>({
    step: "address",
    newEmail: "",
    notice: null,
  });
  const { step, newEmail, notice } = progress;

  if (step === "address") {
    return (
      <AddressStep
        email={email}
        newEmail={newEmail}
        notice={notice}
        onSent={(address, refusal) =>
          setProgress({ step: "current", newEmail: address, notice: refusal })
        }
      />
    );
  }
  if (step === "current") {
    return (
      <CodeStep
        notice={notice}
        description={
          <>
            To check it&apos;s you, enter the code sent to{" "}
            <Address>{email}</Address>.
          </>
        }
        action={{ label: "Continue", pending: "Checking…" }}
        onCode={async (otp) => {
          const { error } = await authClient.emailOtp.requestEmailChange({
            newEmail,
            otp,
          });
          if (!error) {
            setProgress({ step: "new", newEmail, notice: null });
            return null;
          }
          if (isAddressRefusal(error)) {
            setProgress({
              step: "address",
              newEmail,
              notice: refusalMessage(error),
            });
            return null;
          }
          return codeRefusalMessage(error, "Resend the code");
        }}
        onResend={async () => {
          const { refusal } = await sendCurrentCode(email);
          return refusal;
        }}
      />
    );
  }
  return (
    <CodeStep
      description={
        <>
          Enter the code sent to <Address>{newEmail}</Address>. Nothing there?
          That address may already have an account.
        </>
      }
      action={{ label: "Confirm", pending: "Confirming…" }}
      onRestart={() => setProgress({ step: "address", newEmail, notice: null })}
      onCode={async (otp) => {
        const { error } = await authClient.emailOtp.changeEmail({
          newEmail,
          otp,
        });
        return error ? codeRefusalMessage(error, "Start again") : null;
      }}
      onAccepted={async () => {
        // Android's keyboard stays open when its field leaves with the screen before it is down.
        await KeyboardController.dismiss();
        onChanged();
      }}
    />
  );
};
