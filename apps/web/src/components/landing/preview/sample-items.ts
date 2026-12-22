import type {
  ItemAction,
  ItemBlock,
  ItemKind,
  SourceIdentity,
  SourceLogo,
} from "@rebots/db/inbox-types";

import type { ItemRowData } from "@/components/inbox/item-row";
import type { ItemDetailData } from "@/components/inbox/types";

import { ASKS } from "../asks";

/** One sample ask, shaped like the rows the real list and detail pane read. */
export type PreviewItem = ItemDetailData & ItemRowData;

const [TITLES, REFUND, LAUNCH] = ASKS;

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

interface Sample {
  id: string;
  bot: string;
  source: string;
  logo: SourceLogo;
  kind: ItemKind;
  title: string;
  body: string;
  blocks: ItemBlock[];
  actions: ItemAction[];
  /** How long ago the bot filed it. The half minute keeps the age steady while the page loads. */
  age: number;
  seen: boolean;
  deadline?: { in: number; defaultAction: string };
}

// In the order the inbox lists what needs you: deadlines first, then the oldest ask.
// Between them the asks carry every block of docs/contract.md.
const SAMPLES: Sample[] = [
  {
    id: "launch",
    bot: LAUNCH.bot,
    source: LAUNCH.source,
    logo: "openbot",
    kind: "decision",
    title: LAUNCH.title,
    body: "The changelog and the announcement are ready for both dates. The 14th lands before the conference. The 21st leaves a week to close the last beta bugs.",
    blocks: [
      {
        type: "chart",
        chart: "line",
        title: "Open beta bugs",
        unit: "bugs",
        x: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        series: [
          { name: "Open", values: [14, 12, 12, 9, 7, 6, 4] },
          { name: "Blocking", values: [3, 3, 2, 2, 1, 1, 1] },
        ],
      },
    ],
    actions: [
      { id: "14", label: "The 14th", style: "primary" },
      { id: "21", label: "The 21st" },
    ],
    age: 12 * MINUTE + 30 * SECOND,
    seen: true,
    deadline: { in: 2 * HOUR + 30 * SECOND, defaultAction: "21" },
  },
  {
    id: "order-form",
    bot: "sales",
    source: "Dots",
    logo: "openai",
    kind: "todo",
    title: "Sign the Northwind order form",
    body: "Northwind accepted the quote this morning. The order form is waiting in your e-signature inbox, and I can’t sign for you.",
    blocks: [
      {
        type: "markdown",
        text: "- **Plan:** Team, 25 seats\n- **Term:** 12 months, billed yearly\n- **Total:** $7,500\n\nOnce you have signed, I send the kickoff email and book the onboarding call.",
      },
    ],
    actions: [],
    age: 5 * HOUR + 30 * SECOND,
    seen: true,
  },
  {
    id: "x-ads",
    bot: "ads",
    source: "Grok Bot",
    logo: "grok",
    kind: "decision",
    title: "Pause the X ads campaign?",
    body: "X ads brought 10 signups for $640 this week. Each one costs over three times more than a signup from any other channel.",
    blocks: [
      {
        type: "chart",
        chart: "bar",
        title: "Cost per signup",
        unit: "USD",
        x: ["X ads", "Search", "Newsletter", "Referral"],
        series: [{ name: "This week", values: [64, 18, 9, 4] }],
        target: { value: 25, label: "Ceiling 25" },
      },
    ],
    actions: [
      { id: "pause", label: "Pause it", style: "primary" },
      { id: "halve", label: "Halve the budget" },
      { id: "keep", label: "Keep it running" },
    ],
    age: 3 * HOUR + 30 * SECOND,
    seen: false,
  },
  {
    id: "refund",
    bot: REFUND.bot,
    source: REFUND.source,
    logo: "claude",
    kind: "approval",
    title: REFUND.title,
    body: "The customer says the lamp arrived cracked and sent a photo. It is their third order and their first complaint.",
    blocks: [
      {
        type: "table",
        columns: ["Order", "Date", "Total", "Status"],
        rows: [
          ["4821", "Dec 12", 149, "Arrived damaged"],
          ["4307", "Sep 3", 89, "Delivered"],
          ["3952", "Jun 18", 212, "Delivered"],
        ],
      },
    ],
    actions: [
      { id: "refund", label: "Refund $149", style: "primary" },
      { id: "replace", label: "Send a replacement" },
    ],
    age: 2 * HOUR + 30 * SECOND,
    seen: false,
  },
  {
    id: "titles",
    bot: TITLES.bot,
    source: TITLES.source,
    logo: "muse",
    kind: "question",
    title: TITLES.title,
    body: "Clicks on the pricing pages fell for a month while impressions held, so the titles are the suspect. The rewrites are staged and can go live today.",
    blocks: [
      {
        type: "stats",
        items: [
          {
            value: "−30%",
            label: "Clicks in 4 weeks",
            note: "412 to 287 a week",
            tone: "bad",
          },
          { value: "18.4k", label: "Weekly impressions", note: "Flat" },
          {
            value: "1.6%",
            label: "Click rate",
            note: "Was 2.2%",
            tone: "bad",
          },
        ],
      },
      {
        type: "markdown",
        text: "Two of the twelve:\n- `Pricing` becomes **Pricing: plans from $9 a month**\n- `Plans compared` becomes **Free, Team or Business: which plan fits**",
      },
    ],
    actions: [
      { id: "publish", label: "Publish all 12", style: "primary" },
      { id: "test", label: "Test on 4 first" },
      { id: "hold", label: "Hold" },
    ],
    age: 31 * MINUTE + 30 * SECOND,
    seen: false,
  },
];

/** Every platform the sample asks come from, answered or not. */
export const SAMPLE_SOURCES: SourceIdentity[] = SAMPLES.map(
  ({ source, logo }) => ({ name: source, logo })
);

/** The sample inbox as it stands at `now`: ages and the deadline are counted from it. */
export const sampleItems = (now: Date): PreviewItem[] =>
  SAMPLES.map((sample) => {
    const createdAt = new Date(now.getTime() - sample.age);
    return {
      id: sample.id,
      bot: sample.bot,
      kind: sample.kind,
      title: sample.title,
      body: sample.body,
      blocks: sample.blocks,
      actions: sample.actions,
      allowText: true,
      defaultAction: sample.deadline?.defaultAction ?? null,
      expiresAt: sample.deadline
        ? new Date(now.getTime() + sample.deadline.in)
        : null,
      openUrl: null,
      status: "open",
      snoozedUntil: null,
      answer: null,
      answeredAt: null,
      deliveryState: null,
      undoUntil: null,
      createdAt,
      // Nobody edits a sample ask while it is read.
      version: "sample",
      seenAt: sample.seen ? createdAt : null,
      source: { id: sample.source, name: sample.source, logo: sample.logo },
      sourceName: sample.source,
      sourceLogo: sample.logo,
      deliveries: [],
    };
  });
