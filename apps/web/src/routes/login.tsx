import type { SocialProvider } from "@rebots/auth/social";
import { Button } from "@rebots/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldSeparator,
} from "@rebots/ui/components/field";
import { Input } from "@rebots/ui/components/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@rebots/ui/components/input-otp";
import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";

import { Wordmark } from "@/components/brand/wordmark";
import {
  SplitScreen,
  SplitScreenContent,
  SplitScreenPicture,
} from "@/components/split-screen";
import { getSocialProviders } from "@/functions/get-social-providers";
import { authClient, oauthRedirect } from "@/lib/auth-client";
import { socialErrorMessage, socialErrorUrl } from "@/lib/social-sign-in";

const CODE_LENGTH = 6;
const RESEND_AFTER_SECONDS = 30;

const emailSchema = z.object({
  email: z.email("Enter the email you want codes sent to"),
});

const codeSchema = z.object({
  code: z
    .string()
    .regex(/^\d{6}$/u, `Enter the ${CODE_LENGTH} digits from the email`),
});

const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
};

// Both logos are svgl.app's files. Google only allows its own in color.
const SOCIAL = {
  google: {
    label: "Continue with Google",
    logo: "bg-[url(/logos/google.svg)] bg-contain bg-center bg-no-repeat",
  },
  apple: {
    label: "Continue with Apple",
    logo: "bg-current mask-[url(/logos/apple.svg)] mask-contain mask-center mask-no-repeat",
  },
} as const;

const SocialSignIn = ({ providers }: { providers: SocialProvider[] }) => {
  const returnedError = useLocation({
    select: ({ searchStr }) => socialErrorMessage(searchStr),
  });
  const [error, setError] = useState(returnedError);
  const [isLeaving, setIsLeaving] = useState(false);

  const signIn = async (provider: SocialProvider) => {
    setError(null);
    setIsLeaving(true);
    const result = await authClient.signIn.social({
      provider,
      callbackURL: "/inbox?view=needs",
      errorCallbackURL: socialErrorUrl(window.location.href),
    });
    setIsLeaving(false);
    if (result.error) {
      setError(
        result.error.message ?? "Unable to open that sign-in. Try again."
      );
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {providers.map((provider) => {
        const { label, logo } = SOCIAL[provider];
        return (
          <Button
            key={provider}
            type="button"
            variant="secondary"
            size="lg"
            disabled={isLeaving}
            onClick={() => signIn(provider)}
          >
            <span
              aria-hidden
              data-icon="inline-start"
              className={`size-4 ${logo}`}
            />
            {label}
          </Button>
        );
      })}
      <FieldError errors={error ? [{ message: error }] : []} />
    </div>
  );
};

const EmailStep = ({ onSent }: { onSent: (email: string) => void }) => {
  const [error, setError] = useState<string | null>(null);
  const form = useForm({
    defaultValues: { email: "" },
    validators: { onSubmit: emailSchema },
    onSubmit: async ({ value }) => {
      setError(null);
      const email = value.email.trim().toLowerCase();
      const result = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "sign-in",
      });
      if (result.error) {
        setError(result.error.message ?? "Unable to send the code. Try again.");
        return;
      }
      onSent(email);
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
      <form.Field name="email">
        {(field) => (
          <Field
            data-invalid={
              field.state.meta.errors.length > 0 || error !== null || undefined
            }
          >
            <FieldLabel htmlFor={field.name}>Email</FieldLabel>
            <Input
              id={field.name}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoFocus
              placeholder="you@example.com"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            <FieldDescription>
              We email you a 6-digit code. No password to remember.
            </FieldDescription>
            <FieldError
              errors={error ? [{ message: error }] : field.state.meta.errors}
            />
          </Field>
        )}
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

const CodeStep = ({ email, onBack }: { email: string; onBack: () => void }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState(() => Date.now());
  const now = useNow();
  const resendIn = Math.max(
    0,
    RESEND_AFTER_SECONDS - Math.floor((now - sentAt) / 1000)
  );

  const form = useForm({
    defaultValues: { code: "" },
    validators: { onSubmit: codeSchema },
    onSubmit: async ({ value }) => {
      setError(null);
      const result = await authClient.signIn.emailOtp({
        email,
        otp: value.code,
      });
      if (result.error) {
        setError(
          result.error.code === "TOO_MANY_ATTEMPTS"
            ? "Too many tries. Send a new code."
            : "That code doesn't match. Check the latest email, or send a new code."
        );
        form.setFieldValue("code", "");
        return;
      }
      const next = oauthRedirect(result.data);
      if (next) {
        window.location.assign(next);
        return;
      }
      // A session that expired in this tab may have been someone else's.
      queryClient.clear();
      navigate({ to: "/inbox", search: { view: "needs" } });
    },
  });

  const resend = async () => {
    setError(null);
    const result = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "sign-in",
    });
    if (result.error) {
      setError(result.error.message ?? "Unable to send the code. Try again.");
      return;
    }
    setSentAt(Date.now());
  };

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
          <Field
            data-invalid={
              field.state.meta.errors.length > 0 || error !== null || undefined
            }
          >
            <FieldLabel htmlFor="code">Code</FieldLabel>
            <InputOTP
              id="code"
              name="code"
              maxLength={CODE_LENGTH}
              pattern="digits"
              autoComplete="one-time-code"
              autoFocus
              value={field.state.value}
              onValueChange={(value) => {
                field.handleChange(value);
                if (value.length === CODE_LENGTH) {
                  form.handleSubmit();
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
            <FieldDescription>
              Sent to {email}. It expires in 10 minutes.
            </FieldDescription>
            <FieldError
              errors={error ? [{ message: error }] : field.state.meta.errors}
            />
          </Field>
        )}
      </form.Field>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Sign in"}
          </Button>
        )}
      </form.Subscribe>
      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="link" onClick={onBack}>
          Use another email
        </Button>
        <Button
          type="button"
          variant="link"
          disabled={resendIn > 0}
          onClick={resend}
        >
          {resendIn > 0 ? `Send again in ${resendIn}s` : "Send a new code"}
        </Button>
      </div>
    </form>
  );
};

const LoginPage = () => {
  const providers = Route.useLoaderData();
  const [email, setEmail] = useState<string | null>(null);

  return (
    <SplitScreen>
      <SplitScreenContent>
        <h1>
          <Wordmark className="text-3xl" />
        </h1>
        {email ? (
          <CodeStep email={email} onBack={() => setEmail(null)} />
        ) : (
          <>
            {providers.length > 0 && (
              <>
                <SocialSignIn providers={providers} />
                <FieldSeparator>or</FieldSeparator>
              </>
            )}
            <EmailStep onSent={setEmail} />
            <p className="text-muted-foreground text-sm">
              By signing in, you accept the{" "}
              <Link to="/terms" className="underline underline-offset-4">
                terms
              </Link>
              . The{" "}
              <Link to="/privacy" className="underline underline-offset-4">
                privacy page
              </Link>{" "}
              says what is stored.
            </p>
          </>
        )}
      </SplitScreenContent>
      <SplitScreenPicture
        slug="night-booth"
        alt="At night, a robot leans on the counter of a lit ticket booth and hands a ticket to a smaller robot."
        className="object-[60%_60%]"
      />
    </SplitScreen>
  );
};

export const Route = createFileRoute("/login")({
  loader: () => getSocialProviders(),
  component: LoginPage,
});
