import { InboxError } from "./errors";

// A deployed inbox only calls out over TLS; local dev on http:// may call http:// hooks.
export const assertOutboundUrl = (targetUrl: string, baseUrl: string) => {
  const deployed = new URL(baseUrl).protocol === "https:";
  if (deployed && new URL(targetUrl).protocol !== "https:") {
    throw new InboxError("invalid_request", "Use an https:// address");
  }
};
