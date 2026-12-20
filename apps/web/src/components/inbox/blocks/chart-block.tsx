import type { ChartBlock as ChartBlockData } from "@openloops/db/inbox-types";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@openloops/ui/components/chart";
import type { ChartConfig } from "@openloops/ui/components/chart";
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

import { DataTable } from "./data-table";

const SERIES_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
];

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

export const ChartBlock = ({ block }: { block: ChartBlockData }) => (
  <figure className="flex flex-col gap-2">
    <figcaption className="flex flex-wrap items-baseline gap-x-2 text-sm">
      <span className="font-medium">{block.title}</span>
      <span className="text-muted-foreground text-xs">
        {block.unit}
        {block.better === "lower" ? " · lower is better" : null}
      </span>
    </figcaption>
    <ChartContainer
      config={toConfig(block)}
      className="aspect-auto h-52 w-full"
    >
      <Plot block={block} />
    </ChartContainer>
    <details className="text-xs">
      <summary className="text-muted-foreground w-fit cursor-pointer">
        Show data
      </summary>
      <DataTable
        className="mt-2"
        columns={["", ...block.series.map((series) => series.name)]}
        rows={block.x.map((label, point) => [
          label,
          ...block.series.map((series) => series.values[point] ?? null),
        ])}
      />
    </details>
  </figure>
);
