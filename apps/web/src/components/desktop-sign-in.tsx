import { DESKTOP_CLIENT_ID } from "@rebots/auth/desktop";
import { Button } from "@rebots/ui/components/button";
import { useQuery } from "@tanstack/react-query";

import { MatchingCode, StepHeading } from "@/components/sign-in-step";
import { authClient } from "@/lib/auth-client";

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

/** Google refuses to sign anyone in inside an app, so the browser does it and the app waits. */
export const askBrowser = async (): Promise<BrowserRequest> => {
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

/** The app's side of it: the code to compare, until the browser has answered. */
export const BrowserWait = ({
  request,
  onLeave,
}: {
  request: BrowserRequest;
  onLeave: () => void;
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
      <>
        <StepHeading key="refused" title="The app isn't signed in">
          You denied it in the browser, or the code ran out after 10 minutes.
        </StepHeading>
        <Button size="lg" onClick={onLeave}>
          Start again
        </Button>
      </>
    );
  }
  return (
    <>
      <StepHeading title="Finish in your browser">
        Check that it shows this code, then choose Allow.
      </StepHeading>
      <MatchingCode code={request.userCode} />
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" size="lg" onClick={onLeave}>
          Cancel
        </Button>
        <Button
          variant="secondary"
          size="lg"
          onClick={() => openBrowser(request.url)}
        >
          Reopen browser
        </Button>
      </div>
    </>
  );
};
