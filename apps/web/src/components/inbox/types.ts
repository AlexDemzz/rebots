import type { AppRouter } from "@openloops/api/routers/index";
import type { inferRouterOutputs } from "@trpc/server";

type Outputs = inferRouterOutputs<AppRouter>;

export type InboxListItem = Outputs["inbox"]["list"][number];
export type InboxItemDetail = Outputs["inbox"]["get"];
export type SourceListItem = Outputs["sources"]["list"][number];
export type SourceDetail = Outputs["sources"]["get"];
export type InboxView = "needs" | "snoozed" | "waiting" | "done";

export const KIND_LABEL = {
  question: "Question",
  decision: "Decision",
  approval: "Approval",
  todo: "To-do",
} as const;
