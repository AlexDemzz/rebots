import {
  DESKTOP_CLIENT_ID,
  DESKTOP_CONFIRMATION_HEADER,
  DESKTOP_CONFIRMATION_LENGTH,
  WRONG_CONFIRMATION,
} from "@rebots/auth/desktop";
import type { SocialProvider } from "@rebots/auth/social-provider";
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
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { StepHeading } from "@/components/sign-in-step";
import { authClient } from "@/lib/auth-client";
import { openBrowser } from "@/lib/desktop";
import { toast } from "@/lib/toast";

const DEVICE_GRANT = "urn:ietf:params:oauth:grant-type:device_code";
const INBOX_URL = "/inbox?view=needs";
const STILL_WAITING = new Set(["authorization_pending", "slow_down"]);

export interface BrowserRequest {
  provider: SocialProvider;
  deviceCode: string;
  intervalMs: number;
}

type Outcome = "waiting" | "signed-in" | "wrong-code" | "refused";

/** Google refuses to sign anyone in inside an app, so the browser does it and the app waits. */
export const askBrowser = async (
  provider: SocialProvider
): Promise<BrowserRequest> => {
  const { data, error } = await authClient.device.code({
    client_id: DESKTOP_CLIENT_ID,
  });
  if (error) {
    throw new Error("Unable to open your browser. Try again.");
  }
  const url = new URL(data.verification_uri_complete);
  url.searchParams.set("provider", provider);
  openBrowser(url.href);
  return {
    provider,
    deviceCode: data.device_code,
    intervalMs: data.interval * 1000,
  };
};

/** Asks for the session. Only the code that the browser showed gets it; without one, this says whether to go on waiting. */
const collectSession = async (
  deviceCode: string,
  confirmation?: string
): Promise<Outcome> => {
  const { error } = await authClient.device.token(
    {
      grant_type: DEVICE_GRANT,
      device_code: deviceCode,
      client_id: DESKTOP_CLIENT_ID,
    },
    confirmation
      ? { headers: { [DESKTOP_CONFIRMATION_HEADER]: confirmation } }
      : undefined
  );
  if (!error) {
    // A full load, so nothing of an earlier account stays in memory.
    window.location.assign(INBOX_URL);
    return "signed-in";
  }
  // A lost connection has no code of its own: the next try may get through.
  const reason = "error" in error ? String(error.error) : null;
  if (reason === WRONG_CONFIRMATION) {
    return "wrong-code";
  }
  return reason === null || STILL_WAITING.has(reason) ? "waiting" : "refused";
};

const CODE_ERRORS: Partial<Record<Outcome, string>> = {
  "wrong-code": "That code doesn't match. Check the one in your browser.",
  waiting: "Unable to check the code. Try again.",
};

/** The app's side of it: takes the code that the browser shows once the person let the app in. */
export const BrowserWait = ({
  request,
  onReopen,
  onLeave,
}: {
  request: BrowserRequest;
  onReopen: (request: BrowserRequest) => void;
  onLeave: () => void;
}) => {
  const [code, setCode] = useState("");
  // A request stays with the first account that opened it, so another try takes a new one.
  const reopen = useMutation({
    mutationFn: () => askBrowser(request.provider),
    onSuccess: onReopen,
    onError: (error) => {
      toast.error(error.message);
    },
  });
  const confirm = useMutation({
    mutationFn: (confirmation: string) =>
      collectSession(request.deviceCode, confirmation),
    onSuccess: (outcome) => {
      if (outcome === "wrong-code") {
        setCode("");
      }
    },
  });
  const isSigningIn = confirm.isPending || confirm.data === "signed-in";
  // Says when the browser denied it, or when the time ran out.
  const browser = useQuery({
    // Once the session is collected, the request is gone and would read as refused.
    enabled: !isSigningIn,
    queryKey: ["desktop-sign-in", request.deviceCode],
    queryFn: () => collectSession(request.deviceCode),
    // A little over the server's own limit, which counts from the last answer.
    refetchInterval: ({ state }) =>
      state.data === undefined || state.data === "waiting"
        ? request.intervalMs + 500
        : false,
    // The browser is in front while this waits.
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: false,
    retry: false,
    gcTime: 0,
  });

  if (
    !isSigningIn &&
    (browser.data === "refused" || confirm.data === "refused")
  ) {
    return (
      <>
        <StepHeading key="refused" title="The app isn't signed in">
          You denied it in the browser, or the request ran out after 10 minutes.
        </StepHeading>
        <Button size="lg" onClick={onLeave}>
          Start again
        </Button>
      </>
    );
  }

  const canSignIn = !isSigningIn && code.length === DESKTOP_CONFIRMATION_LENGTH;
  const error = confirm.data && CODE_ERRORS[confirm.data];
  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSignIn) {
          confirm.mutate(code);
        }
      }}
    >
      <StepHeading title="Finish in your browser">
        Sign in there and choose Allow, then type the code it shows you.
      </StepHeading>
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor="confirmation">Code</FieldLabel>
        <InputOTP
          id="confirmation"
          maxLength={DESKTOP_CONFIRMATION_LENGTH}
          pattern="letters"
          aria-invalid={error ? true : undefined}
          value={code}
          onValueChange={(value) => {
            const typed = value.toUpperCase();
            setCode(typed);
            if (typed.length === DESKTOP_CONFIRMATION_LENGTH) {
              confirm.mutate(typed);
            }
          }}
        >
          <InputOTPGroup className="w-full">
            {Array.from({ length: DESKTOP_CONFIRMATION_LENGTH }, (_, index) => (
              <InputOTPSlot
                key={`slot-${index}`}
                index={index}
                className="flex-1"
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <FieldDescription>
          No page opened?{" "}
          <Button
            type="button"
            variant="link"
            disabled={reopen.isPending}
            onClick={() => reopen.mutate()}
          >
            Reopen the browser
          </Button>
        </FieldDescription>
        <FieldError errors={error ? [{ message: error }] : []} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="secondary" size="lg" onClick={onLeave}>
          Cancel
        </Button>
        <Button type="submit" size="lg" disabled={!canSignIn}>
          {isSigningIn ? "Signing in…" : "Sign in"}
        </Button>
      </div>
    </form>
  );
};
