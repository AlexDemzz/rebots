import { countOf } from "./format";
import { READ_ANSWERS_MESSAGE } from "./install";
import type { SourceDetail, SourceListItem } from "./types";

export const isWebhookUrl = (text: string) =>
  /^https?:\/\//iu.test(text) && URL.canParse(text);

/** What a test of a webhook came to. */
export const testLine = ({
  ok,
  message,
  requeued,
}: {
  ok: boolean;
  message: string;
  requeued: number;
}) => {
  if (!ok) {
    return `The test failed. ${message}`;
  }
  return requeued > 0
    ? `Test delivered, with ${countOf(requeued, "answer", "answers")} that waited.`
    : "Test delivered.";
};

/** What a page of its webhook reads of a source, in a list or alone. */
export type WebhookSource = Pick<
  SourceDetail,
  "id" | "replyUrl" | "replyDisabledAt" | "replyDisabledReason"
> & { hasReplySecret: boolean };

export const pauseReason = ({
  replyDisabledReason,
}: Pick<SourceDetail, "replyDisabledReason">) =>
  replyDisabledReason ?? "The webhook said it is gone.";

export const UNTIL_IT_WORKS = `Until it works, tell your bot “${READ_ANSWERS_MESSAGE}” to give it your answers.`;

type WebhookState = Pick<SourceListItem, "replyUrl" | "replyDisabledAt">;

export const webhookWorks = (source: WebhookState) =>
  source.replyUrl !== null && source.replyDisabledAt === null;

export const webhookLabel = (source: WebhookState) => {
  if (source.replyUrl === null) {
    return "No webhook";
  }
  return webhookWorks(source) ? "Webhook on" : "Webhook paused";
};
