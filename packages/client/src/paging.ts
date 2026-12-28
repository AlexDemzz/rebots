import type { InboxCounts, InboxView } from "./types";

/** How many rows a list opens with, and how many each "Show more" adds. */
export const PAGE_SIZE = 100;

/** The most the server gives of one list. */
export const MAX_ROWS = 1000;

/** What a list is asked with. Everything that reads one must ask the same, or it reads another. */
export const listInput = ({
  view,
  sourceId,
  limit = PAGE_SIZE,
}: {
  view: InboxView;
  sourceId?: string | undefined;
  limit?: number | undefined;
}) => ({ view, sourceId, limit });

type ListInput = ReturnType<typeof listInput>;

const totalOf = (
  counts: InboxCounts | undefined,
  { view, sourceId }: ListInput
) => {
  const held = sourceId ? counts?.bySource[sourceId] : counts;
  if (!held) {
    return 0;
  }
  // The inbox also lists its updates, which its own count leaves out.
  return view === "needs" ? held.needs + held.updates : held[view];
};

/**
 * How many rows "Show more" would add to a list asked with this limit. Compared with the limit and
 * not with the rows on screen, which are one short while an answer is on its way.
 */
export const nextRows = (counts: InboxCounts | undefined, input: ListInput) => {
  const left = Math.min(totalOf(counts, input), MAX_ROWS) - input.limit;
  return Math.max(0, Math.min(PAGE_SIZE, left));
};

/** Said at the end of a list that goes on past the most the server gives. */
export const cutLine = (counts: InboxCounts | undefined, input: ListInput) =>
  input.limit >= MAX_ROWS && totalOf(counts, input) > MAX_ROWS
    ? `Only the first ${MAX_ROWS.toLocaleString("en-US")} are shown.`
    : null;
