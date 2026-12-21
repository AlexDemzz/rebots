import type { ChartBlock } from "@rebots/db/inbox-types";
import type { ReactNode } from "react";

import { DataTable } from "./data-table";

export const SERIES_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
];

/** A chart block around its plot: the caption above, the numbers as a table below. */
export const ChartFigure = ({
  block,
  children,
}: {
  block: ChartBlock;
  children: ReactNode;
}) => (
  <figure className="flex flex-col gap-2">
    <figcaption className="flex flex-wrap items-baseline gap-x-2 text-sm">
      <span className="font-medium">{block.title}</span>
      <span className="text-muted-foreground text-xs">
        {block.unit}
        {block.better === "lower" ? " · lower is better" : null}
      </span>
    </figcaption>
    {children}
    <details className="text-xs">
      <summary className="text-muted-foreground w-fit cursor-pointer">
        Show data
      </summary>
      <DataTable
        className="mt-2"
        label={`${block.title}, data`}
        columns={["", ...block.series.map((series) => series.name)]}
        rows={block.x.map((label, point) => [
          label,
          ...block.series.map((series) => series.values[point] ?? null),
        ])}
      />
    </details>
  </figure>
);
