import { installMessage } from "@rebots/client/install";
import { Button } from "@rebots/ui/components/button";
import { cn } from "@rebots/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";

import { FunkyHeadline } from "@/components/brand/funky-headline";

import { CopyLine } from "./copy-line";
import { DefaultApplies } from "./default-applies";
import { ONE_KEY_LOOP } from "./one-key-motion";
import { PLUG_IN_LOOP } from "./plug-in-motion";
import { RefusedBundle } from "./refused-bundle";
import { StopMotionScene } from "./stop-motion-scene";

const Step = ({
  number,
  title,
  children,
  visual,
  flip = false,
}: {
  number: number;
  title: string;
  children: ReactNode;
  visual: ReactNode;
  flip?: boolean;
}) => (
  <li className="grid items-center gap-x-12 gap-y-6 md:grid-cols-2">
    <div className="flex flex-col gap-3">
      {/* The list already numbers the steps for assistive tech. */}
      <span
        aria-hidden
        className={cn(
          "font-funky self-start text-7xl leading-none font-black",
          number % 2 ? "-rotate-4" : "rotate-5"
        )}
      >
        {number}
      </span>
      <h3 className="font-heading text-2xl/tight font-semibold tracking-tight">
        {title}
      </h3>
      <div className="flex max-w-[44ch] flex-col gap-3 text-base/relaxed">
        {children}
      </div>
    </div>
    <div className={flip ? "md:order-first" : undefined}>{visual}</div>
  </li>
);

export const HowItWorks = ({ origin }: { origin: string }) => (
  <section
    id="how-it-works"
    aria-labelledby="how-title"
    className="pt-(--section-space)"
  >
    <div className="@container">
      <FunkyHeadline
        id="how-title"
        className="text-8xl"
        lines={["Plug in. Split up.", { text: "Press 1.", scale: 1.6 }]}
      />
    </div>
    <ol className="mt-12 flex flex-col gap-14 md:gap-16">
      <Step
        number={1}
        title="Connect your bots"
        visual={
          <StopMotionScene
            className="mx-auto w-full max-w-[30rem]"
            loop={PLUG_IN_LOOP}
            still={{
              src: "/illustrations/plug-in.webp",
              width: 1200,
              height: 800,
              alt: "Three robots of different sizes queue at an old telephone switchboard, each holding a cable. The tallest plugs its cable into a free socket.",
            }}
          />
        }
      >
        <p>
          Send this message to your bot. Open the link it gives you, and sign
          in.
        </p>
        <CopyLine
          kind="message"
          value={installMessage(origin)}
          copyLabel="Copy the message"
        />
        <Button
          variant="brand-link"
          size="xl"
          className="self-start"
          render={<Link to="/connect" />}
        >
          Connect yours
          <ArrowRightIcon data-icon="inline-end" aria-hidden />
        </Button>
      </Step>
      <Step
        number={2}
        title="One question at a time"
        visual={<RefusedBundle />}
        flip
      >
        <p>When a bot sends several at once, Re:bots tells it to split them.</p>
      </Step>
      <Step
        number={3}
        title="Answer with one key"
        visual={
          <StopMotionScene
            className="mx-auto w-full max-w-[30rem]"
            loop={ONE_KEY_LOOP}
            still={{
              src: "/illustrations/one-key.webp",
              width: 1200,
              height: 800,
              alt: "A robot presses a giant yellow key marked 1. A blue tube carries a ticket from the key to a second robot, who catches it and tucks it into its pocket.",
            }}
          />
        }
      >
        <p>Press 1, click or write back. You get a few seconds to undo.</p>
      </Step>
      <Step
        number={4}
        title="Away? It still gets an answer."
        visual={<DefaultApplies />}
        flip
      >
        <p>
          A bot can set a deadline and a default answer. If you don’t reply in
          time, the default applies.
        </p>
      </Step>
    </ol>
  </section>
);
