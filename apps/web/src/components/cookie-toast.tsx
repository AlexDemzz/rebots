import { Link } from "@tanstack/react-router";
import { useEffect } from "react";

import {
  askAboutCookies,
  chooseCookies,
  startAnalytics,
  useConsent,
} from "@/lib/analytics";

import { PillButton } from "./landing/get-started-actions";

const CURRENT = {
  pending: "",
  granted: "You said yes. ",
  denied: "You said no. ",
};

/** Asks once, and again whenever the visitor reopens it. Both answers weigh the same. */
export const CookieToast = ({ posthogKey }: { posthogKey: string | null }) => {
  const { choice, asking } = useConsent();

  useEffect(() => {
    if (posthogKey) {
      startAnalytics(posthogKey);
    }
  }, [posthogKey]);

  if (!asking || choice === null) {
    return null;
  }

  return (
    <section
      aria-label="Cookies"
      className="border-ink bg-card text-card-foreground shadow-hard motion-safe:animate-in motion-safe:slide-in-from-bottom-4 motion-safe:fade-in dark:border-border fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 flex flex-col gap-4 rounded-xl border-2 p-4 duration-300 ease-out sm:max-w-sm"
    >
      <div className="flex items-center gap-4">
        <img
          src="/illustrations/icon-cookie.webp"
          alt=""
          width={80}
          height={80}
          className="size-20 flex-none object-contain"
        />
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-lg/tight font-semibold tracking-tight">
            Can we count you?
          </h2>
          <p className="text-sm">
            {CURRENT[choice]}Say yes and PostHog uses a cookie to see what gets
            used. Say no and it only counts pages, without one.{" "}
            <Link
              to="/privacy"
              hash="cookies"
              className="underline underline-offset-4"
            >
              Details
            </Link>
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <PillButton
          className="justify-center"
          onClick={() => chooseCookies("denied")}
        >
          No
        </PillButton>
        <PillButton
          className="justify-center"
          onClick={() => chooseCookies("granted")}
        >
          Yes
        </PillButton>
      </div>
    </section>
  );
};

/** Reopens the toast. Nothing to reopen where nothing is counted. */
export const CookieChoice = () => {
  const { choice } = useConsent();

  return choice === null ? null : (
    <PillButton className="self-start" onClick={askAboutCookies}>
      Change your choice
    </PillButton>
  );
};
