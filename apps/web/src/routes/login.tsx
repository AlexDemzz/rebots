import { TOO_MANY_CODES, USE_PASSWORD } from "@rebots/auth/sign-in-error";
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
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";

import { Wordmark } from "@/components/brand/wordmark";
import { BrowserWait, askBrowser } from "@/components/desktop-sign-in";
import type { BrowserRequest } from "@/components/desktop-sign-in";
import { SocialButtons, SocialSignIn } from "@/components/social-sign-in";
import {
  SplitScreen,
  SplitScreenContent,
  SplitScreenPicture,
} from "@/components/split-screen";
import { getSocialProviders } from "@/functions/get-social-providers";
import { afterLogin } from "@/lib/after-login";
import { authClient, oauthRedirect } from "@/lib/auth-client";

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

const passwordSchema = z.object({
  password: z.string().min(1, "Enter the password"),
});

const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
};

/** Where a code is on its way to, or why none was sent this time. */
interface SentTo {
  email: string;
  notice: string | null;
  usesPassword?: boolean;
}

const useEnter = () => {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const queryClient = useQueryClient();
  return (signedIn: unknown) => {
    const next = oauthRedirect(signedIn);
    if (next) {
      window.location.assign(next);
      return;
    }
    // A session that expired in this tab may have been someone else's.
    queryClient.clear();
    navigate({ href: afterLogin(search) });
  };
};

const EmailStep = ({ onSent }: { onSent: (to: SentTo) => void }) => {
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
      // An earlier code still works, so the way to type it stays open.
      if (result.error?.code === TOO_MANY_CODES) {
        onSent({ email, notice: result.error.message ?? null });
        return;
      }
      if (result.error?.code === USE_PASSWORD) {
        onSent({ email, notice: null, usesPassword: true });
        return;
      }
      if (result.error) {
        setError(result.error.message ?? "Unable to send the code. Try again.");
        return;
      }
      onSent({ email, notice: null });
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

const CodeStep = ({
  to: { email, notice },
  onBack,
}: {
  to: SentTo;
  onBack: () => void;
}) => {
  const enter = useEnter();
  const [error, setError] = useState(notice);
  const [wasSent, setWasSent] = useState(notice === null);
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
            ? "Too many tries. Resend the code."
            : "That code doesn't match. Check the latest email, or resend it."
        );
        form.setFieldValue("code", "");
        return;
      }
      enter(result.data);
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
    setWasSent(true);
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
              {wasSent ? "Sent to" : "Look for the latest email to"}{" "}
              <strong className="text-foreground font-medium wrap-anywhere">
                {email}
              </strong>
              .{wasSent ? " It expires in 10 minutes." : null}{" "}
              <Button type="button" variant="link" onClick={onBack}>
                Change email
              </Button>
            </FieldDescription>
            <FieldError
              errors={error ? [{ message: error }] : field.state.meta.errors}
            />
          </Field>
        )}
      </form.Field>
      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="secondary"
          size="lg"
          disabled={resendIn > 0}
          onClick={resend}
        >
          <span className="tabular-nums">
            {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
          </span>
        </Button>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" size="lg" disabled={isSubmitting}>
              {isSubmitting ? "Signing in…" : "Sign in"}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
};

/** Only for the account OpenAI reviews with: everyone else gets a code. */
const PasswordStep = ({
  email,
  onBack,
}: {
  email: string;
  onBack: () => void;
}) => {
  const enter = useEnter();
  const [error, setError] = useState<string | null>(null);
  const form = useForm({
    defaultValues: { password: "" },
    validators: { onSubmit: passwordSchema },
    onSubmit: async ({ value }) => {
      setError(null);
      const result = await authClient.$fetch("/sign-in/review", {
        method: "POST",
        body: { email, password: value.password },
      });
      if (result.error) {
        setError(result.error.message ?? "Unable to sign in. Try again.");
        return;
      }
      enter(result.data);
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
      <form.Field name="password">
        {(field) => (
          <Field
            data-invalid={
              field.state.meta.errors.length > 0 || error !== null || undefined
            }
          >
            <FieldLabel htmlFor={field.name}>Password</FieldLabel>
            <Input
              id={field.name}
              type="password"
              autoComplete="current-password"
              autoFocus
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
            />
            <FieldDescription>
              For{" "}
              <strong className="text-foreground font-medium wrap-anywhere">
                {email}
              </strong>
              .{" "}
              <Button type="button" variant="link" onClick={onBack}>
                Change email
              </Button>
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
    </form>
  );
};

const LoginPage = () => {
  const { providers, isDesktop } = Route.useLoaderData();
  const search = Route.useSearch();
  const [sentTo, setSentTo] = useState<SentTo | null>(null);
  const [request, setRequest] = useState<BrowserRequest | null>(null);
  const browser = useMutation({
    mutationFn: askBrowser,
    onSuccess: setRequest,
  });

  const signInStep = (to: SentTo) =>
    to.usesPassword ? (
      <PasswordStep email={to.email} onBack={() => setSentTo(null)} />
    ) : (
      <CodeStep to={to} onBack={() => setSentTo(null)} />
    );

  const step = () => {
    if (request) {
      return (
        <>
          <Wordmark className="self-start text-3xl" />
          <BrowserWait
            key={request.deviceCode}
            request={request}
            onReopen={setRequest}
            onLeave={() => setRequest(null)}
          />
        </>
      );
    }
    return (
      <>
        <h1>
          <Wordmark className="text-3xl" />
        </h1>
        {sentTo ? (
          signInStep(sentTo)
        ) : (
          <>
            {providers.length > 0 && (
              <>
                {isDesktop ? (
                  <SocialButtons
                    providers={providers}
                    error={browser.error?.message ?? null}
                    disabled={browser.isPending}
                    onPick={(provider) => browser.mutate(provider)}
                  />
                ) : (
                  <SocialSignIn
                    providers={providers}
                    callbackURL={afterLogin(search)}
                  />
                )}
                <FieldSeparator>or</FieldSeparator>
              </>
            )}
            <EmailStep onSent={setSentTo} />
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
      </>
    );
  };

  return (
    <SplitScreen>
      <SplitScreenContent>{step()}</SplitScreenContent>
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
