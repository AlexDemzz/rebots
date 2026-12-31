import { TOO_MANY_CODES } from "@rebots/auth/sign-in-error";
import {
  codeRefusalMessage,
  isAddressRefusal,
  refusalMessage,
} from "@rebots/client/email-change";
import { Button } from "@rebots/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@rebots/ui/components/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@rebots/ui/components/field";
import { Input } from "@rebots/ui/components/input";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import type { ReactNode } from "react";
import { z } from "zod";

import { CodeField, ResendButton, codeSchema } from "@/components/code-field";
import { authClient } from "@/lib/auth-client";
import { useTrackModal } from "@/lib/modal-open";
import { toast } from "@/lib/toast";
import { userQuery } from "@/lib/user-query";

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
  <strong className="text-foreground font-medium wrap-anywhere">
    {children}
  </strong>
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
  const [error, setError] = useState(notice);
  const form = useForm({
    defaultValues: { newEmail },
    validators: {
      onSubmit: z.object({
        newEmail: z
          .email("Enter your new email")
          .refine(
            (value) => value.toLowerCase() !== email.toLowerCase(),
            "This is your email already"
          ),
      }),
    },
    onSubmit: async ({ value }) => {
      setError(null);
      const sent = await sendCurrentCode(email);
      if (sent.hasCode) {
        onSent(value.newEmail.toLowerCase(), sent.refusal);
        return;
      }
      setError(sent.refusal);
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSubmit();
      }}
      className="flex flex-col gap-4"
    >
      <form.Field name="newEmail">
        {(field) => {
          const errors = error ? [{ message: error }] : field.state.meta.errors;
          return (
            <Field data-invalid={errors.length > 0 || undefined}>
              <FieldLabel htmlFor={field.name}>New email</FieldLabel>
              <Input
                id={field.name}
                type="email"
                inputMode="email"
                autoComplete="email"
                autoFocus
                placeholder="you@example.com"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) =>
                  field.handleChange(event.target.value.trim())
                }
              />
              <FieldDescription>
                To check it&apos;s you, a code goes to{" "}
                <Address>{email}</Address> first.
              </FieldDescription>
              <FieldError errors={errors} />
            </Field>
          );
        }}
      </form.Field>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Sending…" : "Send code"}
          </Button>
        )}
      </form.Subscribe>
    </form>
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
  onResend,
}: {
  notice?: string | null;
  description: ReactNode;
  action: { label: string; pending: string };
  onCode: (code: string) => Promise<string | null>;
  /** Without it, the way to another code is in the description. */
  onResend?: () => Promise<string | null>;
}) => {
  const [error, setError] = useState(notice);
  const form = useForm({
    defaultValues: { code: "" },
    validators: { onSubmit: codeSchema },
    onSubmit: async ({ value }) => {
      setError(null);
      const refusal = await onCode(value.code);
      setError(refusal);
      form.setFieldValue("code", "");
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        form.handleSubmit();
      }}
      className="flex flex-col gap-4"
    >
      <form.Field name="code">
        {(field) => (
          <CodeField
            value={field.state.value}
            onChange={field.handleChange}
            onComplete={() => form.handleSubmit()}
            description={description}
            errors={error ? [{ message: error }] : field.state.meta.errors}
          />
        )}
      </form.Field>
      <div className="grid auto-cols-fr grid-flow-col gap-3">
        {onResend ? (
          <ResendButton
            onResend={async () => {
              const refusal = await onResend();
              setError(refusal);
              return refusal === null;
            }}
          />
        ) : null}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" size="lg" disabled={isSubmitting}>
              {isSubmitting ? action.pending : action.label}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
};

interface Progress {
  step: "address" | "current" | "new";
  newEmail: string;
  notice: string | null;
}

/** Mounted with the dialog, so each opening starts over. */
const ChangeEmailSteps = ({
  email,
  onChanged,
}: {
  email: string;
  onChanged: (newEmail: string) => Promise<void>;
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
            {notice ? "Look for the latest email to" : "Sent to"}{" "}
            <Address>{email}</Address>, your current email.
            {notice ? null : " It expires in 10 minutes."}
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
          Sent to <Address>{newEmail}</Address>, your new email. It expires in
          10 minutes. Nothing there? The address may already have a Re:bots
          account.{" "}
          <Button
            type="button"
            variant="link"
            onClick={() =>
              setProgress({ step: "address", newEmail, notice: null })
            }
          >
            Start again
          </Button>
        </>
      }
      action={{ label: "Change email", pending: "Changing…" }}
      onCode={async (otp) => {
        const { error } = await authClient.emailOtp.changeEmail({
          newEmail,
          otp,
        });
        if (error) {
          return codeRefusalMessage(error, "Start again");
        }
        await onChanged(newEmail);
        return null;
      }}
    />
  );
};

/** Better Auth's change of address: a code from the current one, then a code from the new one. */
export const ChangeEmail = ({ email }: { email: string }) => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  useTrackModal(open);

  const finish = async (newEmail: string) => {
    queryClient.setQueryData(
      userQuery.queryKey,
      (user) => user && { ...user, email: newEmail }
    );
    setOpen(false);
    toast.success("Email changed");
    await router.invalidate();
  };

  return (
    // The codes are read in another window: a press beside it must not lose the step.
    <Dialog open={open} onOpenChange={setOpen} closeOnOutsidePress={false}>
      <DialogTrigger
        render={
          <Button variant="secondary" size="sm" aria-label="Change email" />
        }
      >
        Change
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change email</DialogTitle>
        </DialogHeader>
        <ChangeEmailSteps email={email} onChanged={finish} />
      </DialogContent>
    </Dialog>
  );
};
