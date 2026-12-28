import { countOf } from "./format";
import type { SourceListItem } from "./types";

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

type WebhookState = Pick<SourceListItem, "replyUrl" | "replyDisabledAt">;

export const webhookWorks = (source: WebhookState) =>
  source.replyUrl !== null && source.replyDisabledAt === null;

export const webhookLabel = (source: WebhookState) => {
  if (source.replyUrl === null) {
    return "No webhook";
  }
  return webhookWorks(source) ? "Webhook on" : "Webhook paused";
};
