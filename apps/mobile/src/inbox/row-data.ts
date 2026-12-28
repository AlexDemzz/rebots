import { compactAge, dueLabel, dueUrgency } from "@rebots/client/format";
import { outcomeLine } from "@rebots/client/outcome";
import type { Tone } from "@rebots/client/outcome";
import type { InboxListItem } from "@rebots/client/types";
import type { SourceIdentity } from "@rebots/db/inbox-types";

type RowTone = Tone;

/** Everything a row shows, already in words: a row that shows the same again doesn't render. */
export interface RowData {
  id: string;
  title: string;
  bot: string;
  source: SourceIdentity;
  isUnread: boolean;
  isOpen: boolean;
  isUpdate: boolean;
  age: string;
  due: { text: string; tone: RowTone } | null;
  outcome: { text: string; tone: RowTone } | null;
}

const DUE_TONE = {
  overdue: "danger",
  soon: "warning",
  later: "muted",
} as const;

const toRow = (item: InboxListItem, now: number): RowData => {
  const isOpen = item.status === "open" || item.status === "snoozed";
  return {
    id: item.id,
    title: item.title,
    bot: item.bot,
    source: { name: item.sourceName, logo: item.sourceLogo },
    isUnread: isOpen && !item.seenAt,
    isOpen,
    isUpdate: item.series !== null,
    age: compactAge(item.createdAt, now),
    due:
      isOpen && item.expiresAt
        ? {
            text: dueLabel(item.expiresAt, now),
            tone: DUE_TONE[dueUrgency(item.expiresAt, now)],
          }
        : null,
    outcome: outcomeLine(item),
  };
};

export const toRows = (items: InboxListItem[], now: number): RowData[] =>
  items.map((item) => toRow(item, now));

const isSameNote = (a: RowData["due"], b: RowData["due"]) =>
  a?.text === b?.text && a?.tone === b?.tone;

export const isSameRow = (a: RowData, b: RowData) =>
  a.id === b.id &&
  a.title === b.title &&
  a.bot === b.bot &&
  a.source.name === b.source.name &&
  a.source.logo === b.source.logo &&
  a.isUnread === b.isUnread &&
  a.isOpen === b.isOpen &&
  a.isUpdate === b.isUpdate &&
  a.age === b.age &&
  isSameNote(a.due, b.due) &&
  isSameNote(a.outcome, b.outcome);
