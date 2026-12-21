import { cn } from "@rebots/ui/lib/utils";
import type { ReactNode } from "react";

import { FunkyHeadline } from "@/components/brand/funky-headline";

import { ASKS } from "./asks";
import { ONE_KEY_LOOP } from "./one-key-motion";
import { PLUG_IN_LOOP } from "./plug-in-motion";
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

const FilingTranscript = () => (
  <figure
    aria-label="What a bot gets back when it files asks"
    className="border-ink bg-card overflow-clip rounded-xl border-2 font-mono text-xs/relaxed"
  >
    <div className="flex flex-col gap-1.5 border-b border-dashed px-4 py-3">
      <p className="text-muted-foreground">
        file_items, three questions in one
      </p>
      <p>
        <span className="text-destructive font-semibold">bundled_asks</span> The
        item lists 3 questions. File one item per question, all in one request.
      </p>
    </div>
    <div className="flex flex-col gap-1.5 px-4 py-3">
      <p className="text-muted-foreground">file_items, three items</p>
      <ul className="flex flex-col gap-1">
        {ASKS.map((ask) => (
          <li
            key={ask.title}
            className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3"
          >
            <span className="text-success font-semibold">created</span>
            <span>{ask.title}</span>
          </li>
        ))}
      </ul>
    </div>
  </figure>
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
        title="Connect your agents"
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
          Add your inbox to any MCP client and sign in. Each platform shows up
          as a source you name. There is no adapter to install and nothing built
          for one platform.
        </p>
        <p className="bg-card self-start rounded-lg border px-3 py-1.5 font-mono text-sm break-all">
          {origin}/mcp
        </p>
      </Step>
      <Step
        number={2}
        title="Every ask becomes its own item"
        visual={<FilingTranscript />}
        flip
      >
        <p>
          Agents file with one tool. A message that bundles several questions is
          refused, with an error that tells the agent to split it. So your inbox
          only ever holds one ask per item.
        </p>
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
        <p>
          Press 1, click a button or write a sentence. The answer goes back to
          the bot that asked, and you get about eight seconds to undo it.
        </p>
      </Step>
    </ol>
  </section>
);
