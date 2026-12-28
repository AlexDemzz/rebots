import type { ReplyAuthFormat } from "@rebots/db/inbox-types";

import { fromBase64, toBase64 } from "./crypto";

const encoder = new TextEncoder();

const STANDARD_WEBHOOKS_PREFIX = "whsec_";

/** Whether a key says itself that it is for signing. */
export const isMarkedSigningSecret = (key: string): boolean =>
  key.startsWith(STANDARD_WEBHOOKS_PREFIX);

const standardWebhooksKey = (secret: string): Uint8Array<ArrayBuffer> => {
  if (isMarkedSigningSecret(secret)) {
    return fromBase64(secret.slice(STANDARD_WEBHOOKS_PREFIX.length));
  }
  return encoder.encode(secret);
};

/** Whether a secret can sign: what follows whsec_ has to be base64. */
export const isSigningSecret = (secret: string): boolean => {
  try {
    return standardWebhooksKey(secret).length > 0;
  } catch {
    return false;
  }
};

export const signStandardWebhook = async (input: {
  secret: string;
  id: string;
  timestamp: number;
  body: string;
}): Promise<string> => {
  const key = await crypto.subtle.importKey(
    "raw",
    standardWebhooksKey(input.secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${input.id}.${input.timestamp}.${input.body}`)
  );
  return `v1,${toBase64(signature)}`;
};

export const buildReplyHeaders = async (input: {
  auth: ReplyAuthFormat;
  secret: string | null;
  id: string;
  timestamp: number;
  body: string;
}): Promise<Record<string, string>> => {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "user-agent": "Rebots-Webhooks/1",
    "webhook-id": input.id,
    "webhook-timestamp": String(input.timestamp),
    "idempotency-key": input.id,
  };

  if (input.auth === "standard-webhooks") {
    if (!input.secret) {
      throw new Error("A signing secret is required for Standard Webhooks");
    }
    headers["webhook-signature"] = await signStandardWebhook({
      secret: input.secret,
      id: input.id,
      timestamp: input.timestamp,
      body: input.body,
    });
  }

  if (input.auth === "bearer") {
    if (!input.secret) {
      throw new Error("A token is required for Bearer auth");
    }
    headers.authorization = `Bearer ${input.secret}`;
  }

  return headers;
};
