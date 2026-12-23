import type { TableCell } from "@rebots/db/inbox-types";

import { formatNumber, labelWidth } from "./plot";

export const formatCell = (cell: TableCell) => {
  if (cell === null) {
    return "–";
  }
  return typeof cell === "number" ? formatNumber(cell) : cell;
};

/** Longer text wraps instead of widening its column. */
const WIDEST_TEXT = 13;
const PADDING = 24;

/** A width for each column, from what it holds. Together they fill `available` when they are narrower. */
export const layOutColumns = (
  columns: string[],
  rows: TableCell[][],
  { available, fontSize }: { available: number; fontSize: number }
) => {
  const widths = columns.map((column, index) => {
    const widest = Math.max(
      ...[column, ...rows.map((row) => formatCell(row[index] ?? null))].map(
        (text) => labelWidth(text, fontSize)
      )
    );
    return Math.ceil(Math.min(widest, fontSize * WIDEST_TEXT)) + PADDING;
  });
  const total = widths.reduce((sum, width) => sum + width, 0);
  const stretch = Math.max(1, available / total);
  return {
    widths: widths.map((width) => width * stretch),
    isScrollable: total > available,
  };
};

export const numericColumns = (columns: string[], rows: TableCell[][]) =>
  columns.map((_, index) => rows.some((row) => typeof row[index] === "number"));
