export const REPLY_AUTH_FORMATS = [
  "standard-webhooks",
  "bearer",
  "none",
] as const;
export type ReplyAuthFormat = (typeof REPLY_AUTH_FORMATS)[number];

export const SOURCE_NAME_MAX = 60;

/** The platforms whose logo a source can show. A picture and the name the source takes: nothing else may depend on it. */
export const SOURCE_LOGOS = [
  "grok",
  "claude",
  "muse",
  "openai",
  "orca",
  "mausbot",
  "openclaw",
  "hermes-agent",
  "hark",
  "poke",
  "openbot",
] as const;
export type SourceLogo = (typeof SOURCE_LOGOS)[number];

/** What the owner chose to tell a source by. Without a logo, it shows letters of its name. */
export interface SourceIdentity {
  name: string;
  logo: SourceLogo | null;
}

export const ITEM_KINDS = ["question", "decision", "approval", "todo"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export const ITEM_STATUSES = [
  "open",
  "snoozed",
  "answered",
  "delivered",
  "resolved",
  "expired",
  "withdrawn",
] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const DEVICE_PLATFORMS = ["ios", "android"] as const;
export type DevicePlatform = (typeof DEVICE_PLATFORMS)[number];

export const DELIVERY_STATUSES = [
  "pending",
  "delivered",
  "failed",
  "abandoned",
  "cancelled",
] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const DELIVERY_STATES = [
  "sending",
  "retrying",
  "failed",
  "not_sent",
  "awaiting_pickup",
  "delivered",
  "picked_up",
] as const;
export type DeliveryState = (typeof DELIVERY_STATES)[number];

export interface ItemAction {
  id: string;
  label: string;
  style?: "primary" | "danger" | "default";
}

export const BLOCK_TYPES = ["markdown", "stats", "chart", "table"] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

export const CHART_KINDS = ["line", "bar"] as const;
export type ChartKind = (typeof CHART_KINDS)[number];

export const STAT_TONES = ["good", "bad", "neutral"] as const;
export type StatTone = (typeof STAT_TONES)[number];

export interface MarkdownBlock {
  type: "markdown";
  text: string;
}

export interface Stat {
  value: string;
  label: string;
  note?: string;
  tone?: StatTone;
}

export interface StatsBlock {
  type: "stats";
  items: Stat[];
}

export interface ChartSeries {
  name: string;
  values: (number | null)[];
}

export interface ChartBlock {
  type: "chart";
  chart: ChartKind;
  title: string;
  unit: string;
  x: string[];
  series: ChartSeries[];
  target?: { value: number; label?: string };
  better?: "higher" | "lower";
}

export type TableCell = string | number | null;

export interface TableBlock {
  type: "table";
  columns: string[];
  rows: TableCell[][];
}

export type ItemBlock = MarkdownBlock | StatsBlock | ChartBlock | TableBlock;

export interface ItemAnswer {
  action: string | null;
  actionLabel: string | null;
  text: string | null;
  by: "owner" | "default";
}
