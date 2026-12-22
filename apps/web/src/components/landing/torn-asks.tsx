import { Card } from "@rebots/ui/components/card";

import { ASKS } from "./asks";

const [TITLES, REFUND, LAUNCH] = ASKS;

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

/** One chat message drawn as a ticket: two asks stamped yes, the third torn off and waiting. */
export const TornAsks = () => (
  <figure
    aria-label="A bot asks three questions in one message. Two are stamped yes, the third is torn off and still waiting."
    className="@container relative mx-auto w-full max-w-[30rem] py-10 text-base/snug font-medium"
  >
    <StampInk />
    <Card variant="torn" data-torn="foot">
      <div className="pb-3 @md:pb-4 @md:text-lg/snug">
        <p className="pt-4 pr-26 pb-3.5 pl-7 font-bold text-balance @md:pt-6 @md:pb-5">
          <span className="text-muted-foreground mb-0.5 block text-xs font-normal @md:text-sm">
            A bot, in a chat
          </span>
          One message, three questions
        </p>
        <ol>
          <li className="ask-row @md:min-h-21">
            <span>{TITLES.title}</span>
            <span className="stamp-mark motion-safe:animate-stamp-hit -rotate-8 @md:text-2xl/none">
              Yes
            </span>
            {/* The robot stands on the row above and stamps the edge of this mark. */}
            <img
              src="/illustrations/stamp.webp"
              alt=""
              width={240}
              height={450}
              loading="lazy"
              decoding="async"
              className="motion-safe:animate-stamp absolute right-1.5 bottom-[calc(100%-1.25rem)] w-16.5 max-w-none origin-bottom @md:w-21"
            />
          </li>
          <li className="ask-row @md:min-h-21">
            <span>{REFUND.title}</span>
            <span className="stamp-mark rotate-5 @md:text-2xl/none">Yes</span>
          </li>
        </ol>
      </div>
    </Card>
    <div className="motion-safe:animate-ticket-sway mt-2.5 origin-[1.25rem_0] rotate-4">
      <Card variant="torn" data-torn="head">
        <div className="pt-3 pb-1 @md:text-lg/snug">
          <ol start={3}>
            <li className="ask-row @md:min-h-21">
              <span>
                {LAUNCH.title}
                <strong className="text-waiting-text block font-bold">
                  Still waiting.
                </strong>
              </span>
              <span
                aria-hidden
                className="waiting-marker size-4 rounded-full @md:size-5"
              />
            </li>
          </ol>
        </div>
      </Card>
    </div>
  </figure>
);
