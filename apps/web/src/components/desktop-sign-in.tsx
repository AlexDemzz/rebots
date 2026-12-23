import { DESKTOP_CLIENT_ID } from "@rebots/auth/desktop";
import type { SocialProvider } from "@rebots/auth/social";
import { Button } from "@rebots/ui/components/button";
import { useMutation, useQuery } from "@tanstack/react-query";

import { SocialButtons } from "@/components/social-sign-in";
import { authClient } from "@/lib/auth-client";
import { spacedCode } from "@/lib/device-code";

const DEVICE_GRANT = "urn:ietf:params:oauth:grant-type:device_code";
const INBOX_URL = "/inbox?view=needs";
const STILL_WAITING = new Set(["authorization_pending", "slow_down"]);

interface BrowserRequest {
  deviceCode: string;
  userCode: string;
  url: string;
  intervalMs: number;
}

type Outcome = "waiting" | "signed-in" | "refused";

// The app's window hands every new window to the system's browser.
const openBrowser = (url: string) => window.open(url, "_blank", "noopener");

const askBrowser = async (): Promise<BrowserRequest> => {
  const { data, error } = await authClient.device.code({
    client_id: DESKTOP_CLIENT_ID,
  });
  if (error) {
    throw new Error("Unable to open your browser. Try again.");
  }
  openBrowser(data.verification_uri_complete);
  return {
    deviceCode: data.device_code,
    userCode: data.user_code,
    url: data.verification_uri_complete,
    intervalMs: data.interval * 1000,
  };
};

const checkBrowser = async (deviceCode: string): Promise<Outcome> => {
  const { error } = await authClient.device.token({
    grant_type: DEVICE_GRANT,
    device_code: deviceCode,
    client_id: DESKTOP_CLIENT_ID,
  });
  if (!error) {
    // A full load, so nothing of an earlier account stays in memory.
    window.location.assign(INBOX_URL);
    return "signed-in";
  }
  // A lost connection has no code of its own: the next try may get through.
  const isRefusal = "error" in error && !STILL_WAITING.has(String(error.error));
  return isRefusal ? "refused" : "waiting";
};

const Waiting = ({
  request,
  onCancel,
}: {
  request: BrowserRequest;
  onCancel: () => void;
}) => {
  const outcome = useQuery({
    queryKey: ["desktop-sign-in", request.deviceCode],
    queryFn: () => checkBrowser(request.deviceCode),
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

  if (outcome.data === "refused") {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm">
          The browser didn&apos;t let the app in, or it took too long.
        </p>
        <Button variant="secondary" size="lg" onClick={onCancel}>
          Try again
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3" aria-live="polite">
      <p className="text-sm">
        Finish in your browser. It shows the same code:{" "}
        <strong className="font-medium tabular-nums">
          {spacedCode(request.userCode)}
        </strong>
      </p>
      <div className="flex items-center justify-between gap-2">
        <Button variant="link" onClick={() => openBrowser(request.url)}>
          Open the browser again
        </Button>
        <Button variant="link" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
};

/** Google refuses to sign anyone in inside an app, so the browser does it and the app waits. */
export const DesktopSignIn = ({
  providers,
}: {
  providers: SocialProvider[];
}) => {
  const ask = useMutation({ mutationFn: askBrowser });
  return ask.data ? (
    <Waiting request={ask.data} onCancel={() => ask.reset()} />
  ) : (
    <SocialButtons
      providers={providers}
      error={ask.error?.message ?? null}
      disabled={ask.isPending}
      onPick={() => ask.mutate()}
    />
  );
};
