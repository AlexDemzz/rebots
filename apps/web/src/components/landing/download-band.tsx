import { FunkyHeadline } from "@/components/brand/funky-headline";
import type { DesktopPlatform } from "@/lib/downloads";

import { ACCENT_BOT_LOOP } from "./accent-bot-motion";
import { GetStartedActions } from "./get-started-actions";
import { StopMotionScene } from "./stop-motion-scene";

export const DownloadBand = ({
  platform,
}: {
  /** What requestPlatform read for this page. */
  platform: DesktopPlatform | null;
}) => (
  <section
    aria-labelledby="download-title"
    className="page-grid bg-brand on-brand border-ink col-[full] border-t-2 pt-(--section-space) pb-10"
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
        <p className="max-w-[26.5em] text-lg/relaxed">
          Re:bots runs on macOS, Windows and Linux, in your menu bar or tray.
          The same inbox opens in any browser. The iOS app is in beta, and
          Android is coming soon.
        </p>
        <GetStartedActions platform={platform} variant="ink" />
      </div>
      <StopMotionScene
        className="mx-auto w-full max-w-[22rem]"
        loop={ACCENT_BOT_LOOP}
        still={{
          src: "/illustrations/accent-bot.webp",
          width: 800,
          height: 800,
          alt: "A small robot rides a ticket like a flying carpet and waves.",
        }}
      />
    </div>
  </section>
);
