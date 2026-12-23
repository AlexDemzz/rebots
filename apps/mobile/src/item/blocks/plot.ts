import type { ChartBlock } from "@rebots/db/inbox-types";

const NUMBER = new Intl.NumberFormat("en", { maximumFractionDigits: 20 });

export const formatNumber = (value: number) => NUMBER.format(value);

const STEPS = [1, 2, 2.5, 5, 10];

/** Removes what binary fractions add: 0.1 × 3 is 0.30000000000000004. */
const clean = (value: number) => Number(value.toPrecision(12));

/** Round values that cover the range, about `count` steps apart. */
export const niceTicks = (min: number, max: number, count = 4): number[] => {
  const pad = min === max ? Math.abs(min) * 0.1 || 1 : 0;
  const low = min - pad;
  const high = max + pad;
  const rough = (high - low) / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step =
    (STEPS.find((candidate) => candidate * magnitude >= clean(rough)) ?? 10) *
    magnitude;
  const first = Math.floor(clean(low / step));
  const last = Math.ceil(clean(high / step));
  return Array.from({ length: last - first + 1 }, (_, index) =>
    clean((first + index) * step)
  );
};

/** At most this many labels, always with the first and the last. */
export const pickLabels = (total: number, fitting: number): number[] => {
  const count = Math.min(total, Math.max(1, fitting));
  if (count === 1) {
    return [0];
  }
  return Array.from({ length: count }, (_, index) =>
    Math.round((index * (total - 1)) / (count - 1))
  );
};

export interface Point {
  x: number;
  y: number;
}

/** A path that breaks at each missing reading. A reading alone between two gaps can't show in it. */
export const linePath = (points: (Point | null)[]) => {
  const alone: Point[] = [];
  let path = "";
  for (const [index, point] of points.entries()) {
    if (!point) {
      continue;
    }
    const isFirst = !points[index - 1];
    path += `${isFirst ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    if (isFirst && !points[index + 1]) {
      alone.push(point);
    }
  }
  return { path, alone };
};

const WIDE = /[%@mwMWÆŒæœ—…]/u;

const letterWidth = (letter: string) => {
  // Chinese, Japanese, Korean and emoji are about twice as wide.
  if ((letter.codePointAt(0) ?? 0) > 0x2e_7f) {
    return 1.1;
  }
  return WIDE.test(letter) ? 0.95 : 0.6;
};

/** The width of a text in px, a little over rather than under, to lay things out without measuring. */
export const labelWidth = (label: string, fontSize: number) =>
  [...label].reduce(
    (width, letter) => width + fontSize * letterWidth(letter),
    0
  );

const TOP = 8;
const RIGHT = 8;
const AXIS_GAP = 8;
const LABEL_GAP = 8;
/** Room at both ends of a line, so its first and last dots are whole. */
const LINE_INSET = 10;
const BARS_SHARE = 0.72;
const WIDEST_BAR = 40;
const BAR_GAP = 2;

export interface Bar {
  series: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where everything in a chart stands, in px. */
export const layOutChart = (
  block: ChartBlock,
  size: { width: number; height: number; fontSize: number }
) => {
  const isBar = block.chart === "bar";
  // A bar grows from zero, so only a line can be turned over.
  const isFlipped = block.better === "lower" && !isBar;
  const values = [
    ...block.series.flatMap((series) => series.values),
    block.target?.value ?? null,
    isBar ? 0 : null,
  ].filter((value) => value !== null);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const [low = 0] = ticks;
  const high = ticks.at(-1) ?? 1;

  const left =
    Math.max(
      ...ticks.map((tick) => labelWidth(formatNumber(tick), size.fontSize))
    ) + AXIS_GAP;
  const right = size.width - RIGHT;
  const bottom = size.height - size.fontSize * 1.5 - AXIS_GAP;
  const yOf = (value: number) => {
    const share = (value - low) / (high - low);
    return TOP + (isFlipped ? share : 1 - share) * (bottom - TOP);
  };

  const total = block.x.length;
  const inset = isBar ? (right - left) / total / 2 : LINE_INSET;
  const firstX = left + inset;
  const step = total > 1 ? (right - left - inset * 2) / (total - 1) : 0;
  const xOf = (index: number) => firstX + index * step;

  const widest = Math.min(
    Math.max(...block.x.map((label) => labelWidth(label, size.fontSize))),
    (right - left) * 0.4
  );
  const labels = pickLabels(
    total,
    Math.floor((right - left + LABEL_GAP) / (widest + LABEL_GAP))
  ).map((index) => ({
    index,
    text: block.x[index] ?? "",
    width: widest,
    left: Math.min(Math.max(0, xOf(index) - widest / 2), size.width - widest),
  }));

  const points = block.series.map((series) =>
    series.values.map((value, index) =>
      value === null ? null : { x: xOf(index), y: yOf(value) }
    )
  );

  const group = Math.min(
    inset * 2 * BARS_SHARE,
    WIDEST_BAR * block.series.length
  );
  const barWidth = Math.max(
    1,
    (group - BAR_GAP * (block.series.length - 1)) / block.series.length
  );
  const zero = yOf(0);
  const bars: Bar[] = isBar
    ? points.flatMap((line, series) =>
        line.flatMap((point) =>
          point
            ? {
                series,
                x: point.x - group / 2 + series * (barWidth + BAR_GAP),
                y: Math.min(point.y, zero),
                width: barWidth,
                height: Math.abs(point.y - zero),
              }
            : []
        )
      )
    : [];

  return {
    left,
    right,
    top: TOP,
    bottom,
    firstX,
    step,
    bandWidth: inset * 2,
    points,
    bars,
    labels,
    ticks: ticks.map((tick) => ({ text: formatNumber(tick), y: yOf(tick) })),
    targetY: block.target ? yOf(block.target.value) : null,
  };
};

export type ChartLayout = ReturnType<typeof layOutChart>;

export const targetLabel = (target: NonNullable<ChartBlock["target"]>) =>
  target.label ?? `Target ${formatNumber(target.value)}`;

/** What a chart says, for someone who can't see it. */
export const describeChart = (block: ChartBlock) => {
  const readings = block.series.map((series) => {
    const known = series.values.flatMap((value, index) =>
      value === null ? [] : { value, label: block.x[index] ?? "" }
    );
    const [first] = known;
    const last = known.at(-1);
    if (!first || !last || block.chart === "bar") {
      return `${series.name}: ${known
        .map(({ value, label }) => `${label} ${formatNumber(value)}`)
        .join(", ")}.`;
    }
    const numbers = known.map(({ value }) => value);
    return `${series.name}: ${formatNumber(first.value)} on ${first.label}, ${formatNumber(last.value)} on ${last.label}, between ${formatNumber(Math.min(...numbers))} and ${formatNumber(Math.max(...numbers))}.`;
  });
  return [
    `${block.chart === "bar" ? "Bar" : "Line"} chart, ${block.title}, in ${block.unit}.`,
    ...readings,
    block.target
      ? `${targetLabel(block.target)}${block.target.label ? `: ${formatNumber(block.target.value)}` : ""}.`
      : null,
    block.better === "lower" ? "Lower is better." : null,
  ]
    .filter(Boolean)
    .join(" ");
};
