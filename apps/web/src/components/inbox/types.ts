import type { AppRouter } from "@rebots/api/routers/index";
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

/** What the detail pane reads of an item, so it can be drawn from plain data. */
export type ItemDetailData = Pick<
  InboxItemDetail,
  | "id"
  | "bot"
  | "kind"
  | "title"
  | "body"
  | "blocks"
  | "actions"
  | "allowText"
  | "defaultAction"
  | "expiresAt"
  | "openUrl"
  | "status"
  | "snoozedUntil"
  | "answer"
  | "answeredAt"
  | "deliveryState"
  | "undoUntil"
  | "createdAt"
  | "version"
> & {
  source: Pick<InboxItemDetail["source"], "id" | "name">;
  deliveries: Pick<
    InboxItemDetail["deliveries"][number],
    "id" | "lastError" | "nextAttemptAt"
  >[];
};
