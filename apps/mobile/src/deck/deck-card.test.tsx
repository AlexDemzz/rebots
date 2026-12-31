import type { InboxListItem } from "@rebots/client/types";
import { memo } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { DeckCard } from "./deck-card";

// No native views here: each part is only what it holds.
const { Part, Nothing } = vi.hoisted(() => ({
  Part: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Nothing: () => <hr />,
}));
vi.mock(import("react-native"), () => ({ Text: Part, View: Part }));
vi.mock(import("react-native-gesture-handler"), () => ({ ScrollView: Part }));
vi.mock(import("@/components/ui/button"), () => ({
  Button: Object.assign(Part, { Label: memo(Part) }),
}));
vi.mock(import("@/components/ui/icon"), () => ({ Icon: Nothing }));
vi.mock(import("@/components/ui/source-tile"), () => ({ SourceTile: Nothing }));
vi.mock(import("@/item/blocks/item-blocks"), () => ({ ItemBlocks: Nothing }));
vi.mock(import("@/lib/open-url"), () => ({ openUrl: async () => {} }));

const FILED = new Date("2026-12-21T16:17:00Z");

const ITEM: InboxListItem = {
  id: "package",
  userId: "owner",
  sourceId: "scout",
  sourceName: "Scout",
  sourceLogo: null,
  bot: "Scout",
  dedupeKey: "package",
  series: null,
  title: "Is this the right package?",
  actions: [{ id: "yes", label: "Yes, use it", style: "primary" }],
  allowText: false,
  defaultAction: null,
  expiresAt: null,
  openUrl: "https://www.npmjs.com/package/left-pad",
  status: "open",
  snoozedUntil: null,
  seenAt: null,
  answer: null,
  answeredAt: null,
  deliveryState: null,
  pickedUpAt: null,
  resolvedAt: null,
  createdAt: FILED,
  updatedAt: FILED,
};

const textOf = (item: InboxListItem) =>
  renderToStaticMarkup(
    <DeckCard
      item={item}
      detail={undefined}
      now={FILED.getTime()}
      onOpen={Nothing}
      onReply={Nothing}
      onSnooze={Nothing}
    />
  ).replaceAll(/<[^>]*>/gu, "");

describe("the link on a card", () => {
  it.each([
    ["an ask", ITEM],
    ["an update", { ...ITEM, series: "weekly-packages" }],
  ])("shows on %s, right after the question", (_, item) => {
    expect(textOf(item)).toContain("Is this the right package?Open npmjs.com");
  });

  it("is left out when the bot gave none", () => {
    expect(textOf({ ...ITEM, openUrl: null })).not.toContain("Open");
  });
});
