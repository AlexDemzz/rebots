import { Button } from "@rebots/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardTitle,
} from "@rebots/ui/components/card";
import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";

import { startCrashReports } from "@/analytics/crash-reports";
import {
  answerConsent,
  askAgain,
  countPage,
  startAnalytics,
  useConsent,
} from "@/analytics/posthog";
import { COPY } from "@/analytics/question";
import { getDesktopBridge } from "@/lib/desktop";

const CURRENT = {
  pending: "",
  granted: "You said yes. ",
  denied: "You said no. ",
};

/**
 * Asks once, and again whenever the visitor reopens it. Both answers weigh the same. The desktop app
 * never asks: nothing is counted there until it is turned on in the settings.
 */
export const CookieToast = ({ posthogKey }: { posthogKey: string | null }) => {
  const { choice, asking } = useConsent();
  const page = useRouterState({
    select: ({ resolvedLocation }) => resolvedLocation?.pathname,
  });

  useEffect(() => {
    if (posthogKey) {
      startAnalytics(posthogKey);
      startCrashReports(posthogKey);
    }
  }, [posthogKey]);

  useEffect(() => {
    if (page) {
      countPage();
    }
  }, [page]);

  if (!asking || choice === null || getDesktopBridge()) {
    return null;
  }

  return (
    <div className="motion-safe:animate-in motion-safe:slide-in-from-bottom-4 motion-safe:fade-in fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 duration-300 ease-out sm:max-w-sm">
      <Card variant="hard" size="sm" aria-label="Cookies" render={<section />}>
        <CardContent>
          <div className="flex items-center gap-4">
            <img
              src="/illustrations/icon-cookie.webp"
              alt=""
              width={80}
              height={80}
              className="size-20 flex-none object-contain"
            />
            <div className="flex flex-col gap-1">
              <CardTitle
                render={({ children, ...props }) => (
                  <h2 {...props}>{children}</h2>
                )}
              >
                {COPY.title}
              </CardTitle>
              <CardDescription render={<p />}>
                {CURRENT[choice]}
                {COPY.body}{" "}
                <Link
                  to="/privacy"
                  hash="cookies"
                  className="underline underline-offset-4"
                >
                  Details
                </Link>
              </CardDescription>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <div className="grid w-full grid-cols-2 gap-3">
            <Button
              variant="brand-outline"
              size="xl"
              onClick={() => answerConsent(false)}
            >
              {COPY.refuse}
            </Button>
            <Button
              variant="brand-outline"
              size="xl"
              onClick={() => answerConsent(true)}
            >
              {COPY.allow}
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

/** Reopens the toast. Nothing to reopen where nothing is counted, or in the desktop app. */
export const CookieChoice = () => {
  const { choice } = useConsent();

  return choice === null || getDesktopBridge() ? null : (
    <Button
      variant="brand-outline"
      size="xl"
      className="self-start"
      onClick={askAgain}
    >
      Change your choice
    </Button>
  );
};
