import type { ChartBlock as ChartBlockData } from "@rebots/db/inbox-types";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@rebots/ui/components/chart";
import type { ChartConfig } from "@rebots/ui/components/chart";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";

import { ChartFigure, SERIES_COLORS } from "./chart-figure";
import type { PlotSize } from "./chart-renderer";

const DOTS_UP_TO = 12;

const MARGIN = { top: 12, right: 12, bottom: 0, left: 0 };

const seriesKey = (index: number) => `s${index}`;

const toRows = (block: ChartBlockData) =>
  block.x.map((label, point) => ({
    x: label,
    ...Object.fromEntries(
      block.series.map((series, index) => [
        seriesKey(index),
        series.values[point] ?? null,
      ])
    ),
  }));

const toConfig = (block: ChartBlockData): ChartConfig =>
  Object.fromEntries(
    block.series.map((series, index) => [
      seriesKey(index),
      { label: series.name, color: SERIES_COLORS[index] },
    ])
  );

const fromZero = (dataMin: number) => Math.min(0, dataMin);

const Plot = ({ block }: { block: ChartBlockData }) => {
  const rows = toRows(block);
  const reversed = block.better === "lower";
  const xAxis = (
    <XAxis
      dataKey="x"
      tickLine={false}
      axisLine={false}
      tickMargin={8}
      interval="preserveStartEnd"
      padding={block.chart === "line" ? { left: 12, right: 12 } : undefined}
    />
  );
  const yAxis = (
    <YAxis
      width="auto"
      // Every tick is drawn at any plot height, so the axis never thins out on its own.
      interval={0}
      tickLine={false}
      axisLine={false}
      reversed={reversed}
      domain={block.chart === "bar" ? [fromZero, "auto"] : ["auto", "auto"]}
    />
  );
  const target = block.target ? (
    <ReferenceLine
      y={block.target.value}
      stroke="var(--muted-foreground)"
      strokeDasharray="4 4"
      ifOverflow="extendDomain"
      label={{
        value: block.target.label ?? `Target ${block.target.value}`,
        position: "insideTopRight",
        fill: "var(--muted-foreground)",
        fontSize: 11,
      }}
    />
  ) : null;
  const legend =
    block.series.length > 1 ? (
      <ChartLegend content={<ChartLegendContent />} />
    ) : null;

  if (block.chart === "bar") {
    return (
      <BarChart data={rows} title={block.title} margin={MARGIN}>
        <CartesianGrid vertical={false} />
        {xAxis}
        {yAxis}
        <ChartTooltip content={<ChartTooltipContent />} />
        {legend}
        {target}
        {block.series.map((series, index) => (
          <Bar
            key={series.name}
            dataKey={seriesKey(index)}
            fill={`var(--color-${seriesKey(index)})`}
            radius={2}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    );
  }

  return (
    <LineChart data={rows} title={block.title} margin={MARGIN}>
      <CartesianGrid vertical={false} />
      {xAxis}
      {yAxis}
      <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
      {legend}
      {target}
      {block.series.map((series, index) => (
        <Line
          key={series.name}
          dataKey={seriesKey(index)}
          type="linear"
          stroke={`var(--color-${seriesKey(index)})`}
          strokeWidth={2}
          dot={block.x.length <= DOTS_UP_TO}
          isAnimationActive={false}
        />
      ))}
    </LineChart>
  );
};

export const ChartBlock = ({
  block,
  initialSize,
}: {
  block: ChartBlockData;
  /** The plot's size in px when the caller knows it, so the first draw is the right size. */
  initialSize?: PlotSize;
}) => (
  <ChartFigure block={block}>
    <ChartContainer
      config={toConfig(block)}
      className="aspect-auto h-(--plot-height,13rem) w-full"
      initialDimension={initialSize}
    >
      <Plot block={block} />
    </ChartContainer>
  </ChartFigure>
);
