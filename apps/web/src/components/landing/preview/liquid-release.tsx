import { cn } from "@rebots/ui/lib/utils";
import { useEffect, useRef } from "react";
import type { CSSProperties, ComponentProps } from "react";

import { MARK_PATH } from "@/components/brand/mark-path";

// The brand's one motion: the bridge between the two drops stretches, pinches and lets go.
// Distances are in the mark's 32 grid, where the drops rest 9.3 from the centre.
const REST = 9.3;
const STRETCH = 1.12;
const LIFT = REST * STRETCH - REST;
const APART = 12.6 - REST;
const STRETCH_MS = 120;
const IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";
const OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

const JOINED = "origin-[16px_16px] opacity-0 [transform-box:view-box]";
const DROP =
  "origin-center [transform:translateY(var(--apart))] [transform-box:fill-box]";

/** The liquid colon with its drops let go. With `play`, it lets go once as it appears. */
export const LiquidRelease = ({
  play,
  className,
  ...props
}: ComponentProps<"svg"> & { play: boolean }) => {
  const joined = useRef<SVGPathElement>(null);
  const neck = useRef<SVGPathElement>(null);
  const apart = useRef<SVGGElement>(null);
  const top = useRef<SVGCircleElement>(null);
  const bottom = useRef<SVGCircleElement>(null);

  useEffect(() => {
    if (!play) {
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const running = still
      ? [
          joined.current?.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 80,
          }),
          apart.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 90,
            delay: 60,
            fill: "backwards",
          }),
        ]
      : [
          joined.current?.animate(
            [
              { opacity: 1, transform: "scaleY(1)" },
              { opacity: 1, transform: `scaleY(${STRETCH})` },
            ],
            { duration: STRETCH_MS, easing: IN_OUT }
          ),
          apart.current?.animate([{ opacity: 0 }, { opacity: 0 }], {
            duration: STRETCH_MS,
          }),
          neck.current?.animate(
            [
              { opacity: 1, transform: `scale(1, ${STRETCH})` },
              { opacity: 0, transform: `scale(0.15, ${STRETCH})` },
            ],
            { duration: 90, delay: STRETCH_MS, easing: IN_OUT }
          ),
          top.current?.animate(
            [
              { transform: `translateY(${-LIFT}px) scaleY(${STRETCH})` },
              { transform: `translateY(${-APART}px) scaleY(1)` },
            ],
            { duration: 180, delay: STRETCH_MS, easing: OUT }
          ),
          bottom.current?.animate(
            [
              { transform: `translateY(${LIFT}px) scaleY(${STRETCH})` },
              { transform: `translateY(${APART}px) scaleY(1)` },
            ],
            { duration: 180, delay: STRETCH_MS, easing: OUT }
          ),
        ];
    return () => {
      for (const animation of running) {
        animation?.cancel();
      }
    };
  }, [play]);

  return (
    <svg
      viewBox="8 -3 16 38"
      fill="currentColor"
      aria-hidden
      className={cn("block", className)}
      {...props}
    >
      <path ref={joined} d={MARK_PATH} className={JOINED} />
      <path ref={neck} d={MARK_PATH} className={JOINED} />
      <g ref={apart}>
        <circle
          ref={top}
          cx="16"
          cy={16 - REST}
          r="5.5"
          className={DROP}
          style={{ "--apart": `${-APART}px` } as CSSProperties}
        />
        <circle
          ref={bottom}
          cx="16"
          cy={16 + REST}
          r="5.5"
          className={DROP}
          style={{ "--apart": `${APART}px` } as CSSProperties}
        />
      </g>
    </svg>
  );
};
