import { FunkyHeadline } from "@/components/brand/funky-headline";

import { ASKS } from "./asks";
import { LOST_TICKET_LEAP, LOST_TICKET_LOOP } from "./lost-ticket-motion";
import { StopMotionFigure } from "./stop-motion-figure";

export const OriginStory = () => (
  <section aria-labelledby="story-title" className="pt-(--section-space)">
    <div className="@container">
      <FunkyHeadline
        id="story-title"
        className="text-8xl"
        lines={[
          "Three questions in.",
          { text: "Two answers out.", scale: 0.62 },
        ]}
      />
    </div>
    <div className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] md:items-center">
      <div className="flex flex-col gap-6">
        <p className="max-w-[48ch] text-lg/relaxed">
          Re:bots exists because of one lost answer. A bot put three questions
          in a single chat message. Two got a reply. The third scrolled away,
          and nobody went back for it.
        </p>
        <div className="flex max-w-[26rem] flex-col gap-2.5 text-base/snug">
          <div className="border-ink bg-card rounded-2xl rounded-es-sm border-2 px-4 py-3">
            <p className="text-muted-foreground text-xs">A bot, in a chat</p>
            <ol className="mt-1.5 list-inside list-decimal">
              {ASKS.map((ask) => (
                <li key={ask.title}>{ask.title}</li>
              ))}
            </ol>
          </div>
          <div className="border-ink bg-brand self-end rounded-2xl rounded-ee-sm border-2 px-4 py-2">
            <p className="text-brand-muted-foreground text-xs">You</p>
            <p>Yes, and yes.</p>
          </div>
          <p className="border-ink flex items-baseline gap-2.5 rounded-2xl border-2 border-dashed px-4 py-3">
            <span
              aria-hidden
              className="waiting-marker size-2.5 flex-none rounded-full"
            />
            <span>
              {ASKS[2].title}{" "}
              <strong className="text-waiting-text font-semibold">
                Still waiting.
              </strong>
            </span>
          </p>
        </div>
        <p className="max-w-[48ch] text-lg/relaxed">
          So in Re:bots every ask is its own item, with its own status. It stays
          in front of you until it is answered, expired, withdrawn or resolved.
        </p>
      </div>
      <StopMotionFigure
        className="mx-auto w-full max-w-[26rem]"
        loop={LOST_TICKET_LOOP}
        action={LOST_TICKET_LEAP}
        still={{
          src: "/illustrations/lost-ticket.webp",
          width: 1024,
          height: 1024,
        }}
        label="Jump"
        description="On a rooftop, two tickets hang from a clothesline while a third blows away in the wind. A robot on tiptoe reaches for it, too late."
      />
    </div>
  </section>
);
