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
});

describe(connectionSince, () => {
  it.each([
    ["nothing changed", [source(1, 2)], [source(1, 2)], "waiting"],
    ["a new source was allowed", [], [source(5, null)], "allowed"],
    ["a new source got a question", [], [source(5, 6)], "connected"],
    ["a source was allowed again", [source(1, 2)], [source(5, 2)], "allowed"],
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
      "waiting",
    ],
  ])("when %s", (_, before, now, state) => {
    expect(connectionSince(before, now).state).toBe(state);
  });

  it("notices a bot that already worked once it sets up its answers, then its test question", () => {
    expect(
      [source(1, 2), source(1, 6)].map(
        (now) =>
          connectionSince([source(1, 2)], [{ ...now, setUpAt: at(5) }]).state
      )
    ).toStrictEqual(["allowed", "connected"]);
  });

  it("knows what the bot said of webhooks since, and nothing older", () => {
    const said = (minute: number, takesWebhook: boolean) => ({
      ...source(5, 6),
      setUpAt: at(minute),
      takesWebhook,
    });
    const before = [{ ...said(1, true), allowedAt: at(0) }];

    expect(
      [said(1, true), said(7, true), said(7, false)].map(
        (now) => connectionSince(before, [now]).takesWebhook
      )
    ).toStrictEqual([null, true, false]);
  });

  it("follows the source that changed", () => {
    const other = source(1, 2, "src_2");

    expect(connectionSince([other], [other, source(5, 6)]).source?.id).toBe(
      "src_1"
    );
  });
});
