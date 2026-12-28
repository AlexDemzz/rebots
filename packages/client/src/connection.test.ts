import { describe, expect, it } from "vitest";

import { connectionSince } from "./connection";

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 12, minute));
const source = (
  allowed: number | null,
  filed: number | null,
  id = "src_1"
) => ({
  id,
  allowedAt: allowed === null ? null : at(allowed),
  lastFiledAt: filed === null ? null : at(filed),
  setUpAt: null,
  takesWebhook: null,
  replyUrl: null,
  replyDisabledAt: null,
});

describe(connectionSince, () => {
  it.each([
    ["nothing changed", [source(1, 2)], [source(1, 2)], "message"],
    ["a new source was allowed", [], [source(5, null)], "finish"],
    ["a new source got a question", [], [source(5, 6)], "connected"],
    ["a source was allowed again", [source(1, 2)], [source(5, 2)], "finish"],
    ["and then got a question", [source(1, 2)], [source(5, 6)], "connected"],
    [
      "a bot allowed earlier files its first question",
      [source(1, null)],
      [source(1, 6)],
      "connected",
    ],
    [
      "a bot that works already files one more",
      [source(1, 2)],
      [source(1, 6)],
      "message",
    ],
  ])("when %s", (_, before, now, step) => {
    expect(connectionSince(before, now).step).toBe(step);
  });

  it("notices a bot that already worked once it sets up its answers, then its test question", () => {
    expect(
      [source(1, 2), source(1, 6)].map(
        (now) =>
          connectionSince([source(1, 2)], [{ ...now, setUpAt: at(5) }]).step
      )
    ).toStrictEqual(["question", "connected"]);
  });

  it.each([
    ["said so before", 1, true, {}, "connected"],
    ["says so now", 7, true, {}, "webhook"],
    [
      "says so, and it is paused",
      7,
      true,
      { replyDisabledAt: at(8) },
      "webhook",
    ],
    ["says so, and it works", 7, true, { replyDisabledAt: null }, "connected"],
    ["says it has none", 7, false, {}, "connected"],
  ])(
    "asks for the webhook of a bot that %s",
    (_, minute, takesWebhook, webhook, step) => {
      const before = { ...source(0, null), setUpAt: at(1), takesWebhook };
      const now = {
        ...source(5, 6),
        setUpAt: at(minute),
        takesWebhook,
        ...("replyDisabledAt" in webhook && {
          replyUrl: "https://hooks.example.test/answers",
          ...webhook,
        }),
      };

      expect(connectionSince([before], [now]).step).toBe(step);
    }
  );

  it("follows the source that changed", () => {
    const other = source(1, 2, "src_2");

    expect(connectionSince([other], [other, source(5, 6)])).toMatchObject({
      source: { id: "src_1" },
    });
  });
});
