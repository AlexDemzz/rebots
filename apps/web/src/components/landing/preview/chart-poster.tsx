import type { ChartBlock } from "@rebots/db/inbox-types";
import type { CSSProperties } from "react";

import {
  ChartFigure,
  SERIES_COLORS,
} from "@/components/inbox/blocks/chart-figure";

const NICE_STEPS = [1, 2, 2.5, 4, 5, 10];
const INTERVALS = 4;

/** Round axis ticks around the values, the way the chart library picks them. */
const ticksAround = (values: number[]) => {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const rough = (high - low || 1) / INTERVALS;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step =
    (NICE_STEPS.find((nice) => nice >= rough / magnitude) ?? 10) * magnitude;
  const first = Math.floor(low / step) * step;
  const count = Math.ceil((high - first) / step);
  return Array.from({ length: count + 1 }, (_, index) => first + index * step);
};

const percent = (share: number) => `${(share * 100).toFixed(2)}%`;

/**
 * A line chart drawn in plain HTML and SVG, for the still the server sends: the chart
 * library draws nothing until it runs in a browser. It keeps the real chart's box and
 * layout, so the real one takes its place without moving anything. Bars are left to
 * the real chart: the still only ever opens on a line. Assistive tech skips it: the
 * caption and the data table around it say the same.
 */
export const ChartPoster = ({ block }: { block: ChartBlock }) => {
  const values = block.series.flatMap((series) =>
    series.values.filter((value) => value !== null)
  );
  const ticks = block.chart === "line" ? ticksAround(values) : [];
  const [bottom = 0] = ticks;
  const top = ticks.at(-1) ?? 1;
  const across = (point: number) => point / Math.max(1, block.x.length - 1);
  const down = (value: number) => (top - value) / (top - bottom);

  return (
    <ChartFigure block={block}>
      <div
        data-slot="chart"
        aria-hidden
        className="text-muted-foreground grid h-(--plot-height,13rem) w-full grid-cols-[auto_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_1.875rem_auto] pe-3 pt-3 text-xs"
      >
        <div className="relative pe-1.5 text-end tabular-nums">
          <span className="invisible">{top}</span>
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute end-1.5 top-(--y) -translate-y-1/2"
              style={{ "--y": percent(down(tick)) } as CSSProperties}
            >
              {tick}
            </span>
          ))}
        </div>
        <div className="relative">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="bg-border/50 absolute inset-x-0 top-(--y) h-px"
              style={{ "--y": percent(down(tick)) } as CSSProperties}
            />
          ))}
          <div className="absolute inset-x-3 inset-y-0">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
            >
              {ticks.length > 0
                ? block.series.map((series, index) => (
                    <polyline
                      key={series.name}
                      fill="none"
                      stroke={SERIES_COLORS[index]}
                      strokeWidth={2}
                      vectorEffect="non-scaling-stroke"
                      points={series.values
                        .flatMap((value, point) =>
                          value === null
                            ? []
                            : [`${across(point) * 100},${down(value) * 100}`]
                        )
                        .join(" ")}
                    />
                  ))
                : null}
            </svg>
            {ticks.length > 0
              ? block.series.flatMap((series, index) =>
                  series.values.map((value, point) =>
                    value === null ? null : (
                      <span
                        key={`${series.name}-${block.x[point]}`}
                        className="bg-card absolute top-(--y) left-(--x) size-2 -translate-1/2 rounded-full border-2 border-(--series)"
                        style={
                          {
                            "--x": percent(across(point)),
                            "--y": percent(down(value)),
                            "--series": SERIES_COLORS[index],
                          } as CSSProperties
                        }
                      />
                    )
                  )
                )
              : null}
          </div>
        </div>
        <div className="relative col-start-2 mx-3">
          {block.x.map((label, point) => (
            <span
              key={label}
              className="absolute top-2.75 left-(--x) -translate-x-1/2 whitespace-nowrap"
              style={{ "--x": percent(across(point)) } as CSSProperties}
            >
              {label}
            </span>
          ))}
        </div>
        {block.series.length > 1 ? (
          <div className="text-foreground col-span-2 flex items-center justify-center gap-4 pt-3">
            {block.series.map((series, index) => (
              <span key={series.name} className="flex items-center gap-1.5">
                <span
                  className="size-2 flex-none rounded-xs bg-(--series)"
                  style={{ "--series": SERIES_COLORS[index] } as CSSProperties}
                />
                {series.name}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </ChartFigure>
  );
};
