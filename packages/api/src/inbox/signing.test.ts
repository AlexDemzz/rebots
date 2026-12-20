import { Webhook } from "standardwebhooks";
import { describe, expect, it } from "vitest";

import { buildReplyHeaders } from "./signing";

const secret = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";

describe("Standard Webhooks signing", () => {
  it("produces headers the reference verifier accepts", async () => {
    const body = JSON.stringify({
      type: "inbox.item.answered",
      data: { item_id: "itm_1" },
    });
    const timestamp = Math.floor(Date.now() / 1000);
    const headers = await buildReplyHeaders({
      auth: "standard-webhooks",
      secret,
      id: "msg_123",
      timestamp,
      body,
    });

    const verified = new Webhook(secret).verify(body, headers);

    expect(verified).toStrictEqual(JSON.parse(body));
  });

  it("fails verification when the body is altered", async () => {
    const headers = await buildReplyHeaders({
      auth: "standard-webhooks",
      secret,
      id: "msg_123",
      timestamp: Math.floor(Date.now() / 1000),
      body: '{"a":1}',
    });

    expect(() => new Webhook(secret).verify('{"a":2}', headers)).toThrow(
      "No matching signature found"
    );
  });

  it("sends a bearer token and no signature for bearer auth", async () => {
    const headers = await buildReplyHeaders({
      auth: "bearer",
      secret: "token-123",
      id: "msg_1",
      timestamp: 1,
      body: "{}",
    });

    expect(headers.authorization).toBe("Bearer token-123");
    expect(headers["webhook-signature"]).toBeUndefined();
  });
});
