import { FunkyHeadline } from "@/components/brand/funky-headline";

import { ACCENT_BOT_LOOP, ACCENT_BOT_WAVING } from "./accent-bot-motion";
import { GetStartedActions } from "./get-started-actions";
import { StopMotionFigure } from "./stop-motion-figure";

export const DownloadBand = () => (
  <section
    aria-labelledby="download-title"
    className="page-grid bg-brand on-brand border-ink col-[full] border-y-2 py-(--section-space)"
  >
    <div className="grid items-center gap-x-10 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)]">
      <div className="@container flex flex-col gap-7">
        <FunkyHeadline
          id="download-title"
          className="text-9xl"
          lines={[
            { text: "Don’t leave", scale: 0.62 },
            { text: "your bots", scale: 1.3 },
            { text: "on read.", scale: 1.3 },
          ]}
        />
        <p className="max-w-[40ch] text-lg/relaxed">
          Re:bots is a macOS app that sits in your menu bar. The same inbox
          opens in any browser.
        </p>
        <GetStartedActions tone="brand" />
      </div>
      <StopMotionFigure
        className="mx-auto w-full max-w-[22rem]"
        loop={ACCENT_BOT_LOOP}
        action={ACCENT_BOT_WAVING}
        still={{
          src: "/illustrations/accent-bot.webp",
          width: 800,
          height: 800,
        }}
        label="Wave back"
        description="A small robot rides a ticket like a flying carpet and waves."
      />
    </div>
  </section>
);
