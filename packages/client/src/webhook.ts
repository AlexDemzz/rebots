import { countOf } from "./format";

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
