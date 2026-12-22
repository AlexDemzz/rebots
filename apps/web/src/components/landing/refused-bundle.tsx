import type { ReactNode } from "react";

/** A cut-paper balloon, askew like the headlines. Its tail comes down 35% along its width. */
const Balloon = ({ children }: { children: ReactNode }) => (
  <div className="absolute top-0 left-[65.5%] -translate-x-[35%] whitespace-nowrap">
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="fill-brand stroke-ink drop-shadow-hard absolute inset-0 size-full overflow-visible stroke-3"
    >
      <path
        d="M3 5 L98 1 L96 74 L46 77 L35 99 L30 78 L1 81 Z"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
    <p className="relative px-3 pt-2.75 pb-6 text-sm/snug font-bold tracking-tight @xs:px-4 @xs:text-base/snug">
      {children}
    </p>
  </div>
);

/** One layer of refused-bundle.png. The layers share its frame, so they stack in register. */
const Layer = ({ name, className }: { name: string; className?: string }) => (
  <img
    src={`/illustrations/refused-bundle-${name}.webp`}
    alt=""
    width={960}
    height={542}
    loading="lazy"
    decoding="async"
    className={className}
  />
);

/** Step 2: a message that bundles three questions is turned away at the door. */
export const RefusedBundle = () => (
  <figure
    aria-label="A doorman robot turns away a bot carrying three questions tied together."
    className="@container mx-auto w-full max-w-[30rem]"
  >
    <div className="relative pt-15">
      <Balloon>One ask per item.</Balloon>
      <div className="grid *:col-1 *:row-1">
        <div className="motion-safe:animate-bundle-push relative origin-[15%_100%]">
          <Layer name="carrier" />
          <span
            aria-hidden
            className="text-3xl/none font-extrabold *:absolute *:-translate-1/2 @md:text-4xl/none"
          >
            <span className="top-[18%] left-[18.5%] -rotate-9">?</span>
            <span className="top-[41.5%] left-[19.5%] -rotate-6">?</span>
            <span className="top-[60%] left-[20%] -rotate-7">?</span>
          </span>
        </div>
        <Layer name="posts" />
        <Layer
          name="doorman"
          className="motion-safe:animate-doorman-refuse origin-[62%_100%]"
        />
      </div>
    </div>
  </figure>
);
