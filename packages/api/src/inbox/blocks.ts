import { BLOCK_TYPES, CHART_KINDS, STAT_TONES } from "@rebots/db/inbox-types";
import { z } from "zod";

export const BLOCK_LIMITS = {
  blocks: 8,
  json: 16_000,
  charts: 2,
  markdown: 2000,
  stats: 4,
  statValue: 32,
  statLabel: 48,
  statNote: 64,
  chartTitle: 80,
  unit: 24,
  points: 60,
  pointLabel: 32,
  series: 4,
  seriesName: 40,
  targetLabel: 40,
  columns: 6,
  columnName: 40,
  rows: 20,
  cell: 120,
} as const;

const text = (max: number) => z.string().trim().min(1).max(max);

const markdownBlockSchema = z.strictObject({
  type: z.literal("markdown"),
  text: text(BLOCK_LIMITS.markdown),
});

const statsBlockSchema = z.strictObject({
  type: z.literal("stats"),
  items: z
    .array(
      z.strictObject({
        value: text(BLOCK_LIMITS.statValue),
        label: text(BLOCK_LIMITS.statLabel),
        note: text(BLOCK_LIMITS.statNote).optional(),
        tone: z.enum(STAT_TONES).optional(),
      })
    )
    .min(1)
    .max(BLOCK_LIMITS.stats)
    .refine(
      (items) => new Set(items.map((stat) => stat.label)).size === items.length,
      { message: "Stat labels must be unique" }
    ),
});

const chartBlockSchema = z
  .strictObject({
    type: z.literal("chart"),
    chart: z.enum(CHART_KINDS),
    title: text(BLOCK_LIMITS.chartTitle),
    unit: text(BLOCK_LIMITS.unit),
    x: z.array(text(BLOCK_LIMITS.pointLabel)).min(1).max(BLOCK_LIMITS.points),
    series: z
      .array(
        z.strictObject({
          name: text(BLOCK_LIMITS.seriesName),
          values: z.array(z.number().nullable()),
        })
      )
      .min(1)
      .max(BLOCK_LIMITS.series)
      .refine(
        (series) =>
          new Set(series.map((entry) => entry.name)).size === series.length,
        { message: "Series names must be unique" }
      ),
    target: z
      .strictObject({
        value: z.number(),
        label: text(BLOCK_LIMITS.targetLabel).optional(),
      })
      .optional(),
    better: z.enum(["higher", "lower"]).optional(),
  })
  .superRefine((chart, ctx) => {
    if (chart.chart === "line" && chart.x.length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["x"],
        message:
          "A line needs at least 2 points. Use a stats block for one reading.",
      });
    }
    for (const [index, series] of chart.series.entries()) {
      if (series.values.length !== chart.x.length) {
        ctx.addIssue({
          code: "custom",
          path: ["series", index, "values"],
          message: `Give one value per x label: ${chart.x.length} expected, ${series.values.length} given. Use null for a missing value.`,
        });
      }
      if (series.values.every((value) => value === null)) {
        ctx.addIssue({
          code: "custom",
          path: ["series", index, "values"],
          message: "A series needs at least one value.",
        });
      }
    }
  });

const tableBlockSchema = z
  .strictObject({
    type: z.literal("table"),
    columns: z
      // The column that names the rows often has no name of its own.
      .array(z.string().trim().max(BLOCK_LIMITS.columnName))
      .min(1)
      .max(BLOCK_LIMITS.columns)
      .refine((columns) => new Set(columns).size === columns.length, {
        message: "Column names must be unique",
      }),
    rows: z
      .array(
        z.array(
          z.union([
            z.string().trim().max(BLOCK_LIMITS.cell),
            z.number(),
            z.null(),
          ])
        )
      )
      .min(1)
      .max(BLOCK_LIMITS.rows),
  })
  .superRefine((table, ctx) => {
    for (const [index, row] of table.rows.entries()) {
      if (row.length !== table.columns.length) {
        ctx.addIssue({
          code: "custom",
          path: ["rows", index],
          message: `Give one cell per column: ${table.columns.length} expected, ${row.length} given.`,
        });
      }
    }
  });

const blockSchema = z.discriminatedUnion(
  "type",
  [markdownBlockSchema, statsBlockSchema, chartBlockSchema, tableBlockSchema],
  { error: `type must be one of: ${BLOCK_TYPES.join(", ")}` }
);

export const blocksSchema = z
  .array(blockSchema)
  .max(BLOCK_LIMITS.blocks)
  .superRefine((blocks, ctx) => {
    const charts = blocks.filter((block) => block.type === "chart").length;
    if (charts > BLOCK_LIMITS.charts) {
      ctx.addIssue({
        code: "custom",
        message: `Use at most ${BLOCK_LIMITS.charts} charts per item.`,
      });
    }
    if (JSON.stringify(blocks).length > BLOCK_LIMITS.json) {
      ctx.addIssue({
        code: "custom",
        message: `blocks must stay under ${BLOCK_LIMITS.json} characters of JSON.`,
      });
    }
  });

export type BlocksInput = z.infer<typeof blocksSchema>;
