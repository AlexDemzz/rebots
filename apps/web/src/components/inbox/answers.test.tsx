// @vitest-environment jsdom
import { setTimeout as sleep } from "node:timers/promises";

import type { Triage } from "@rebots/client/triage";
import type { ItemDetailData } from "@rebots/client/types";
import {
  act,
  cleanup,
  createEvent,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Answers } from "./answers";

const ITEM: ItemDetailData = {
  id: "launch",
  bot: "Scout",
  kind: "question",
  title: "Which day do we launch?",
  body: null,
  blocks: null,
  actions: [],
  allowText: true,
  defaultAction: null,
  expiresAt: null,
  openUrl: null,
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

const writeReply = (text: string) => {
  const answer = vi.fn<Triage["answer"]>(settled);
  const triage: Triage = {
    answer,
    dismiss: settled,
    markDone: settled,
    snooze: settled,
    close: settled,
    retry: settled,
    undo: vi.fn<Triage["undo"]>(),
    undoLast: vi.fn<Triage["undoLast"]>(),
    markSeen: vi.fn<Triage["markSeen"]>(),
    busy: false,
  };
  render(<Answers item={ITEM} triage={triage} replyRef={createRef()} />);
  const field = screen.getByRole("textbox");
  fireEvent.change(field, { target: { value: text } });
  return { answer, field };
};

describe("the reply field", () => {
  afterEach(cleanup);

  it.each([
    ["⌘+Enter", { metaKey: true }],
    ["Ctrl+Enter", { ctrlKey: true }],
  ])("sends the reply on %s", async (_, modifier) => {
    const { answer, field } = writeReply("Go with the 21st.");

    fireEvent.keyDown(field, { key: "Enter", ...modifier });

    await waitFor(() => expect(answer).toHaveBeenCalledOnce());

    expect(answer.mock.calls[0]?.slice(1)).toStrictEqual([
      null,
      "Go with the 21st.",
    ]);
  });

  it.each([
    ["Enter", { key: "Enter" }],
    ["Shift+Enter", { key: "Enter", shiftKey: true }],
    ["Ctrl+Shift+Enter", { key: "Enter", ctrlKey: true, shiftKey: true }],
    ["Ctrl+Alt+Enter", { key: "Enter", ctrlKey: true, altKey: true }],
    ["⌘+J", { key: "j", metaKey: true }],
    ["Ctrl+J", { key: "j", ctrlKey: true }],
  ])("leaves %s to the browser", async (_, init) => {
    const { answer, field } = writeReply("Go with the 21st.");

    const press = createEvent.keyDown(field, init);
    await act(async () => {
      fireEvent(field, press);
      // Sending validates first, so a reply would only leave a moment later.
      await sleep(20);
    });

    expect(answer).not.toHaveBeenCalled();
    expect(press.defaultPrevented).toBeFalsy();
  });
});
