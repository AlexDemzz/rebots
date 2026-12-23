import { FunkyHeadline } from "@/components/brand/funky-headline";
import type { DesktopPlatform } from "@/lib/downloads";

import { GetStartedActions } from "./get-started-actions";
import { HERO_LINES } from "./hero-lines";

export const Hero = ({
  platform,
}: {
  /** What requestPlatform read for this page. */
  platform: DesktopPlatform | null;
}) => (
  <section aria-labelledby="hero-title" className="pt-2">
    <div className="@container">
      <div className="hero-layout">
        <FunkyHeadline
          as="h1"
          id="hero-title"
          className="hero-headline"
          lines={HERO_LINES}
        />
        <p className="max-w-[30.5em] text-lg/relaxed">
          Lots of them. Re:bots is the inbox where your AI agents file every
          question, approval and to‑do. You answer with a button, a key or a
          sentence, and it goes back to the bot that asked.
        </p>
        <GetStartedActions platform={platform} />
        <img
          src="/illustrations/hero-scene.webp"
          srcSet="/illustrations/hero-scene-600.webp 600w, /illustrations/hero-scene-900.webp 900w, /illustrations/hero-scene.webp 1200w"
          sizes="(min-width: 45.5rem) min(44vw, 27.3rem), min(100vw - 2rem, 30rem)"
          alt="Three small robots bring their tickets to a blue mailbox: one runs in waving a ticket, one pushes a ticket into the slot. Beside it sits a giant yellow key marked 1."
          width={1200}
          height={800}
          fetchPriority="high"
          className="hero-scene pointer-events-none"
        />
      </div>
    </div>
  </section>
);
