// @vitest-environment jsdom
import type { Triage } from "@rebots/client/triage";
import type { ItemDetailData } from "@rebots/client/types";
import { cleanup, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ItemBar } from "./item-bar";
import { ItemDetail } from "./item-detail";

const ITEM: ItemDetailData = {
  id: "package",
  bot: "Scout",
  series: null,
  title: "Is this the right package?",
  body: "Open the link of this ask, then pick an answer.",
  blocks: null,
  actions: [{ id: "yes", label: "Yes, use it", style: "primary" }],
  allowText: false,
  defaultAction: null,
  expiresAt: null,
  openUrl: "https://www.npmjs.com/package/left-pad",
  status: "open",
  snoozedUntil: null,
  answer: null,
  answeredAt: null,
  deliveryState: null,
  undoUntil: null,
  createdAt: new Date("2026-12-21T16:17:00Z"),
  version: "1",
  source: { id: "scout", name: "Scout", logo: null },
  deliveries: [],
};

const settled = () => Promise.resolve();

const show = (item: ItemDetailData) => {
  const triage: Triage = {
    answer: settled,
    dismiss: settled,
    snooze: settled,
    close: settled,
    retry: settled,
    undo: vi.fn<Triage["undo"]>(),
    undoLast: vi.fn<Triage["undoLast"]>(),
    markSeen: vi.fn<Triage["markSeen"]>(),
    busy: false,
  };
  render(
    <>
      <ItemBar
        item={item}
        triage={triage}
        snoozeOpen={false}
        onSnoozeOpenChange={vi.fn<(open: boolean) => void>()}
      />
      <ItemDetail item={item} triage={triage} replyRef={createRef()} />
    </>
  );
};

const isBefore = (first: HTMLElement, second: HTMLElement) =>
  Boolean(
    // oxlint-disable-next-line no-bitwise
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING
  );

describe("the link of an item", () => {
  afterEach(cleanup);

  it.each([
    ["an ask", ITEM],
    ["an update", { ...ITEM, series: "weekly-packages" }],
    ["an answered ask", { ...ITEM, status: "answered" as const }],
  ])("shows once in %s, with the name of its site", (_, item) => {
    show(item);

    const link = screen.getByRole("link");

    expect(link.textContent).toContain("Open npmjs.com");
    expect(link.getAttribute("href")).toBe(ITEM.openUrl);
  });

  it("stands between the question and its text, before the answers", () => {
    show(ITEM);
    const link = screen.getByRole("link");

    expect(isBefore(screen.getByRole("heading"), link)).toBeTruthy();
    expect(isBefore(link, screen.getByText(/^Open the link/u))).toBeTruthy();
    expect(
      isBefore(link, screen.getByRole("button", { name: /Yes, use it/u }))
    ).toBeTruthy();
  });

  it("is left out when the bot gave none", () => {
    show({ ...ITEM, openUrl: null });

    expect(screen.queryByRole("link")).toBeNull();
  });
});
