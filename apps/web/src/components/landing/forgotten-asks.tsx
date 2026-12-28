import { Card } from "@rebots/ui/components/card";
import { cn } from "@rebots/ui/lib/utils";

import { REFUND } from "./asks";

/** One turn of the loop. The robot answers the first and the fourth, and the rest go by. */
const FEED = [
  { bot: "travel", question: "Take the 7:40 train?", turn: "-rotate-2" },
  { bot: "legal", question: "Accept their terms?", turn: "rotate-3" },
  { bot: "dev", question: "Merge the login fix?", turn: "-rotate-1" },
  { bot: "hiring", question: "Book the interview?", turn: "rotate-2" },
  { bot: "data", question: "Drop the old table?", turn: "-rotate-3" },
  { bot: "ads", question: "Pause the X ads?", turn: "rotate-1" },
] as const;

/**
 * The tickets that carry a stamp, by position in the doubled feed. The first starts stamped.
 * The second turn takes the place of the first when the loop starts over, so its first
 * ticket is stamped on the way there, three questions after the fourth.
 */
const STAMPED: Record<number, "already" | "first" | "second"> = {
  0: "already",
  3: "first",
  6: "second",
};

const TICKETS = [...FEED, ...FEED].map((ask, position) => ({
  ...ask,
  position,
}));

/** Roughens a stamped mark and eats specks out of it, like ink on paper. */
const StampInk = () => (
  <svg aria-hidden width="0" height="0" className="absolute">
    <filter id="stamp-ink">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" />
      <feDisplacementMap in="SourceGraphic" scale="1.6" result="rough" />
      <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" />
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -8 5.7" />
      <feComposite in="rough" operator="in" />
    </filter>
  </svg>
);

/** Waiting, stamped, or waiting until the robot comes down on it. */
const AskMark = ({
  stamped,
}: {
  stamped: (typeof STAMPED)[number] | undefined;
}) => {
  if (!stamped) {
    return <span className="waiting-marker size-4 flex-none rounded-full" />;
  }
  if (stamped === "already") {
    return <span className="stamp-mark -rotate-8">Yes</span>;
  }
  const second = stamped === "second";
  return (
    <span className="grid items-center justify-items-end *:col-1 *:row-1">
      <span
        className={cn(
          "waiting-marker size-4 rounded-full opacity-0",
          second
            ? "motion-safe:animate-feed-unstamped-second"
            : "motion-safe:animate-feed-unstamped"
        )}
      />
      <span
        className={cn(
          "stamp-mark -rotate-8",
          second
            ? "motion-safe:animate-feed-stamped-second"
            : "motion-safe:animate-feed-stamped"
        )}
      >
        Yes
      </span>
    </span>
  );
};

/** Questions push each other up and out of sight, faster than the robot can stamp them. */
export const ForgottenAsks = () => (
  <figure
    aria-label="Questions from bots push each other up and out of sight. A robot stamps yes on a few of them. A refund is still waiting."
    className="@container relative mx-auto w-full max-w-[30rem] text-base/snug font-bold [--feed-slot:5.25rem]"
  >
    <StampInk />
    <div aria-hidden className="ask-feed">
      <ul className="motion-safe:animate-feed-climb">
        {TICKETS.map(({ bot, question, turn, position }) => (
          <li key={position} className={cn("h-(--feed-slot)", turn)}>
            <Card variant="torn">
              <div className="flex items-center justify-between gap-3 py-3 ps-7 pe-6 @md:text-lg/snug">
                <p>
                  <span className="text-muted-foreground block text-xs font-normal @md:text-sm">
                    {bot}
                  </span>
                  {question}
                </p>
                <AskMark stamped={STAMPED[position]} />
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
    {/* It stands over the fourth ticket, where the marks are made. */}
    <img
      src="/illustrations/stamp.webp"
      alt=""
      width={240}
      height={450}
      loading="lazy"
      decoding="async"
      className="motion-safe:animate-feed-stamper absolute end-6 top-[calc(var(--feed-slot)*3.4)] w-16.5 max-w-none origin-bottom -translate-y-full @md:w-21"
    />
    <div className="motion-safe:animate-ticket-sway relative me-4 -mt-14 origin-[1.25rem_0] rotate-4 @md:me-10">
      <Card variant="torn">
        <div className="flex items-start justify-between gap-3 py-5 ps-8 pe-7 text-xl/snug @md:text-2xl/snug">
          <p>
            <span className="text-muted-foreground block text-sm font-normal @md:text-base">
              {REFUND.bot}
            </span>
            {REFUND.title}
            <strong className="text-waiting-text block">Still waiting.</strong>
          </p>
          <span
            aria-hidden
            className="waiting-marker mt-1 size-5 flex-none rounded-full"
          />
        </div>
      </Card>
    </div>
  </figure>
);
