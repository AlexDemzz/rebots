import { findBundledAsks, itemInputSchema } from "@rebots/api/inbox/item-input";
import { BLOCK_TYPES, ITEM_KINDS } from "@rebots/db/inbox-types";
import { describe, expect, it } from "vitest";

import { sampleItems } from "./sample-items";
import {
  UNDO_WINDOW_MS,
  initialState,
  reduce,
  undoable,
} from "./triage-machine";
import type { PreviewEvent, PreviewState } from "./triage-machine";

const NOW = Date.parse("2026-12-21T16:17:00Z");

const start = () => initialState(sampleItems(new Date(NOW)));
const ids = (state: PreviewState) => state.items.map((item) => item.id);
const run = (state: PreviewState, ...events: PreviewEvent[]) => {
  let next = state;
  for (const event of events) {
    next = reduce(next, event);
  }
  return next;
};
const dismiss = (id: string, now: number): PreviewEvent => ({
  type: "answer",
  id,
  action: "dismissed",
  text: null,
  now,
});
const step = (offset: number): PreviewEvent => ({
  type: "step",
  offset,
  now: NOW,
});

describe("the sample asks", () => {
  const items = sampleItems(new Date(NOW));

  it("are asks the contract accepts", () => {
    const refused = items.flatMap((item) => {
      const input = {
        bot: item.bot,
        dedupe_key: item.id,
        kind: item.kind,
        title: item.title,
        body: item.body ?? undefined,
        blocks: item.blocks ?? undefined,
        actions: item.actions,
        default_action: item.defaultAction ?? undefined,
        // The contract refuses a deadline in the past, and NOW is one by the time this runs.
        expires_at: item.expiresAt
          ? new Date(Date.now() + 3_600_000).toISOString()
          : undefined,
      };
      const parsed = itemInputSchema.safeParse(input);
      const why = parsed.success
        ? findBundledAsks(parsed.data)?.message
        : parsed.error.message;
      return why ? [{ ask: item.title, why }] : [];
    });

    expect(refused).toStrictEqual([]);
  });

  it("show every kind of ask and every block", () => {
    expect(new Set(items.map((item) => item.kind))).toStrictEqual(
      new Set(ITEM_KINDS)
    );
    expect(
      new Set(items.flatMap((item) => item.blocks ?? []).map((b) => b.type))
    ).toStrictEqual(new Set(BLOCK_TYPES));
  });

  it("open on an ask that carries a line chart, a deadline and a default", () => {
    const [first] = items;

    expect(start().selectedId).toBe(first?.id);
    // The still the server sends only knows how to draw a line chart.
    expect(first?.blocks).toContainEqual(
      expect.objectContaining({ type: "chart", chart: "line" })
    );
    expect(first?.expiresAt?.getTime()).toBeGreaterThan(NOW);
    expect(first?.actions.map((action) => action.id)).toContain(
      first?.defaultAction
    );
  });
});

describe("answering", () => {
  it("takes the ask out of the list and opens the next one", () => {
    const before = start();
    const [first, second] = ids(before);
    const after = reduce(before, {
      type: "answer",
      id: "launch",
      action: "14",
      text: null,
      now: NOW,
    });

    expect(first).toBe("launch");
    expect(ids(after)).toStrictEqual(ids(before).slice(1));
    expect(after.selectedId).toBe(second);
    expect(after.answered.at(-1)?.item.answer).toStrictEqual({
      action: "14",
      actionLabel: "The 14th",
      text: null,
      by: "owner",
    });
  });

  it("opens the previous ask when the last of the list is answered", () => {
    const before = run(start(), { type: "select", id: "titles", now: NOW });
    const after = reduce(before, {
      type: "answer",
      id: "titles",
      action: "hold",
      text: null,
      now: NOW,
    });

    expect(after.selectedId).toBe(ids(before).at(-2));
  });

  it("keeps the open ask open when another one is answered", () => {
    const after = reduce(start(), {
      type: "answer",
      id: "refund",
      action: "dismissed",
      text: null,
      now: NOW,
    });

    expect(after.selectedId).toBe("launch");
    expect(ids(after)).not.toContain("refund");
    expect(after.answered.at(-1)?.item.answer?.actionLabel).toBe("Dismissed");
  });

  it("takes a written reply, trimmed", () => {
    const after = reduce(start(), {
      type: "answer",
      id: "launch",
      action: null,
      text: "  The 14th, but only if checkout is fixed.  ",
      now: NOW,
    });

    expect(after.answered.at(-1)?.item.answer).toStrictEqual({
      action: null,
      actionLabel: null,
      text: "The 14th, but only if checkout is fixed.",
      by: "owner",
    });
  });

  it("ignores an empty reply and an action the ask does not offer", () => {
    const before = start();

    expect(
      run(
        before,
        { type: "answer", id: "launch", action: null, text: "   ", now: NOW },
        { type: "answer", id: "launch", action: "28", text: null, now: NOW },
        { type: "answer", id: "gone", action: "14", text: null, now: NOW }
      )
    ).toBe(before);
  });

  it("marks the ask it opens as read", () => {
    const before = start();
    const [, next] = before.items;
    const unread = before.items.find((item) => !item.seenAt);
    const after = run(
      before,
      { type: "select", id: unread?.id, now: NOW },
      { type: "answer", id: "launch", action: "14", text: null, now: NOW }
    );

    expect(unread).toBeDefined();
    expect(
      after.items.find((item) => item.id === unread?.id)?.seenAt
    ).toStrictEqual(new Date(NOW));
    expect(
      after.items.find((item) => item.id === next?.id)?.seenAt
    ).toStrictEqual(next?.seenAt);
  });

  it("empties the list, and replay fills it again", () => {
    const before = start();
    const empty = run(
      before,
      ...before.items.map((item) => dismiss(item.id, NOW))
    );

    expect(empty.items).toStrictEqual([]);
    expect(empty.selectedId).toBeUndefined();
    expect(empty.answered).toHaveLength(before.items.length);

    const again = reduce(empty, {
      type: "replay",
      items: sampleItems(new Date(NOW)),
    });

    expect(again).toStrictEqual(before);
  });
});

describe("undo", () => {
  it("puts the last answered ask back in its place and opens it", () => {
    const before = start();
    const after = run(
      before,
      dismiss("x-ads", NOW),
      dismiss("launch", NOW + 1000),
      { type: "undo", now: NOW + 2000 },
      { type: "undo", now: NOW + 3000 }
    );

    expect(ids(after)).toStrictEqual(ids(before));
    expect(after.selectedId).toBe("x-ads");
    expect(after.answered).toStrictEqual([]);
    expect(after.items.find((item) => item.id === "x-ads")).toMatchObject({
      status: "open",
      answer: null,
    });
  });

  it("takes back one answer by id and leaves the others", () => {
    const after = run(start(), dismiss("x-ads", NOW), dismiss("launch", NOW), {
      type: "undo",
      id: "x-ads",
      now: NOW + 1000,
    });

    expect(ids(after)).toContain("x-ads");
    expect(ids(after)).not.toContain("launch");
    expect(after.answered.map((entry) => entry.item.id)).toStrictEqual([
      "launch",
    ]);
  });

  it("is refused once the answer has left", () => {
    const answered = run(start(), dismiss("launch", NOW));
    const late = NOW + UNDO_WINDOW_MS;

    expect(undoable(answered, late - 1)?.item.id).toBe("launch");
    expect(undoable(answered, late)).toBeUndefined();

    const after = reduce(answered, { type: "undo", now: late });

    expect(ids(after)).not.toContain("launch");
    expect(after.answered).toStrictEqual([]);
  });
});

describe("moving through the list", () => {
  it("steps to the next and previous ask and stops at both ends", () => {
    const before = start();
    const order = ids(before);

    expect(run(before, step(-1)).selectedId).toBe(order[0]);
    expect(run(before, step(1), step(1)).selectedId).toBe(order[2]);
    expect(run(before, ...order.map(() => step(1)), step(-1)).selectedId).toBe(
      order.at(-2)
    );
  });

  it("opens the first ask when none is open", () => {
    const closed = run(start(), { type: "select", id: undefined, now: NOW });

    expect(closed.selectedId).toBeUndefined();
    expect(
      reduce(closed, { type: "step", offset: -1, now: NOW }).selectedId
    ).toBe("launch");
  });
});

describe("snoozing", () => {
  it("puts the ask off without an answer to undo", () => {
    const before = start();
    const after = reduce(before, {
      type: "snooze",
      id: "launch",
      until: new Date(NOW + 3_600_000),
      now: NOW,
    });

    expect(ids(after)).toStrictEqual(ids(before).slice(1));
    expect(after.selectedId).toBe(ids(before)[1]);
    expect(after.snoozed).toBe(1);
    expect(undoable(after, NOW)).toBeUndefined();
  });
});
