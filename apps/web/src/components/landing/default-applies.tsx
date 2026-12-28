import { Card } from "@rebots/ui/components/card";
import { cn } from "@rebots/ui/lib/utils";

import { LAUNCH } from "./asks";

const ROW =
  "border-ink/30 mx-7 flex items-center justify-between gap-3 border-t-2 border-dashed py-2";

/** One layer of away.png. The layers share its frame, so they stack in register. */
const Layer = ({ name, className }: { name: string; className?: string }) => (
  <img
    src={`/illustrations/away-${name}.webp`}
    alt=""
    width={1200}
    height={800}
    loading="lazy"
    decoding="async"
    className={cn("h-auto w-full", className)}
  />
);

/**
 * Step 4: nobody answers, so the clock runs out and the ticket gets its default stamped on.
 * Where motion is reduced it is already stamped. The ink of the stamp is defined in ForgottenAsks.
 */
export const DefaultApplies = () => (
  <figure
    aria-label="A robot sleeps in a hammock while an alarm clock rings. The deadline of its ticket passes, and the default answer is stamped on it."
    className="@container mx-auto w-full max-w-[30rem]"
  >
    <div
      aria-hidden
      className="relative mx-6 -rotate-2 text-base/snug @md:mx-12"
    >
      <Card variant="torn" data-torn="foot">
        <div className="pb-3">
          <p className="px-7 pt-4 pb-3 font-bold text-balance @md:text-lg/snug">
            <span className="text-muted-foreground mb-0.5 block text-xs font-normal @md:text-sm">
              {LAUNCH.bot}
            </span>
            {LAUNCH.title}
          </p>
          <p className={ROW}>The 14th</p>
          <p className={cn(ROW, "font-bold")}>
            The 21st
            <span className="text-warning grid justify-items-end text-sm font-medium *:col-1 *:row-1">
              <span className="motion-safe:animate-default-wait opacity-0">
                Applies in <span className="default-countdown" />
              </span>
              <span className="motion-safe:animate-default-applied">
                Applied by default
              </span>
            </span>
          </p>
        </div>
      </Card>
      <span className="stamp-mark motion-safe:animate-default-stamp absolute end-5 bottom-14 -rotate-8 @md:text-2xl/none">
        The 21st
      </span>
    </div>
    <div className="relative -mt-[27%] grid *:col-1 *:row-1">
      {/* Behind the hammock, whose edge hides where the robot is cut. It breathes from there. */}
      <Layer
        name="robot"
        className="motion-safe:animate-nap origin-[36%_78.5%]"
      />
      <Layer name="scene" />
    </div>
  </figure>
);
