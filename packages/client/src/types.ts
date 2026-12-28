import type { AppRouter } from "@rebots/api/routers/index";
import type { inferRouterOutputs } from "@trpc/server";

type Outputs = inferRouterOutputs<AppRouter>;

export type InboxListItem = Outputs["inbox"]["list"][number];
export type InboxItemDetail = Outputs["inbox"]["get"];
export type SourceListItem = Outputs["sources"]["list"][number];
export type SourceDetail = Outputs["sources"]["get"];
export type InboxCounts = Outputs["inbox"]["counts"];
export type InboxView = "needs" | "snoozed" | "waiting" | "done";

/** What the detail pane reads of an item, so it can be drawn from plain data. */
export type ItemDetailData = Pick<
  InboxItemDetail,
  | "id"
  | "bot"
  | "series"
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
  source: Pick<InboxItemDetail["source"], "id" | "name" | "logo">;
  deliveries: Pick<
    InboxItemDetail["deliveries"][number],
    "id" | "lastError" | "nextAttemptAt"
  >[];
};
