import type { ChartBlock } from "@rebots/db/inbox-types";
import { createContext } from "react";
import type { ComponentType } from "react";

export interface PlotSize {
  width: number;
  height: number;
}

/**
 * What draws a chart block. Unset, the inbox loads its chart library on demand. A page
 * that already has it, or that must draw without it, provides its own.
 */
export const ChartRenderer = createContext<{
  Chart: ComponentType<{ block: ChartBlock; initialSize?: PlotSize }>;
  /** The plot's size in px when the page knows it, so the first draw is the right size. */
  initialSize?: PlotSize;
} | null>(null);
