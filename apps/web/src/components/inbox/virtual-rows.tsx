import type { InboxListItem } from "@rebots/client/types";
import { measureElement, useVirtualizer } from "@tanstack/react-virtual";
import { useImperativeHandle, useRef, useState } from "react";
import type { CSSProperties, ReactNode, Ref } from "react";

/** What a row takes to stand at its place in the list. */
export interface RowPlace {
  ref: Ref<HTMLLIElement>;
  "data-index": number;
  "aria-setsize": number;
  "aria-posinset": number;
  style: CSSProperties & { "--row-top": string };
}

export interface RowsHandle {
  /** Scrolls just enough to show the row of an item. */
  reveal: (id: string) => void;
}

/**
 * Draws only the rows in sight: each J redraws the list, which takes a fifth of a second with a
 * thousand rows. The selected row is always drawn, even out of sight, because the focus goes to it.
 */
export const VirtualRows = ({
  ref,
  items,
  selectedId,
  children,
}: {
  ref: Ref<RowsHandle>;
  items: InboxListItem[];
  selectedId: string | undefined;
  children: (item: InboxListItem, place: RowPlace) => ReactNode;
}) => {
  const list = useRef<HTMLUListElement>(null);
  // Stays that of an item that was just closed: its row gets the focus back.
  const [keptId, setKeptId] = useState(selectedId);
  if (selectedId && selectedId !== keptId) {
    setKeptId(selectedId);
  }
  const kept = items.findIndex(({ id }) => id === keptId);

  // The rule is about React Compiler, which this app does not run, and any use of the library trips it.
  // oxlint-disable-next-line react/incompatible-library
  const rows = useVirtualizer({
    count: items.length,
    getScrollElement: () =>
      list.current?.closest<HTMLElement>("[data-slot=pane-scroller]") ?? null,
    getItemKey: (index) => items[index]?.id ?? index,
    estimateSize: () => 54,
    gap: 1,
    overscan: 8,
    // Clear of the fades at both ends of the pane.
    scrollPaddingStart: 40,
    scrollPaddingEnd: 40,
    // A narrow window hides the list behind the open item, where every row measures nothing.
    measureElement: (element, entry, instance) =>
      element.getClientRects().length === 0
        ? (instance.measurementsCache[instance.indexFromElement(element)]
            ?.size ?? 54)
        : measureElement(element, entry, instance),
  });

  useImperativeHandle(ref, () => ({
    reveal: (id) => {
      const index = items.findIndex((item) => item.id === id);
      if (index !== -1) {
        rows.scrollToIndex(index);
      }
    },
  }));

  const inSight = rows.getVirtualItems();
  const keptRow = rows.measurementsCache[kept];
  const drawn = [
    ...inSight.filter(({ index }) => index < kept),
    ...(keptRow ? [keptRow] : []),
    ...inSight.filter(({ index }) => index > kept),
  ];

  return (
    <ul
      ref={list}
      className="relative h-(--rows-height)"
      style={{ "--rows-height": `${rows.getTotalSize()}px` } as CSSProperties}
    >
      {drawn.map(({ index, start }) => {
        const item = items[index];
        return item
          ? children(item, {
              ref: rows.measureElement,
              "data-index": index,
              "aria-setsize": items.length,
              "aria-posinset": index + 1,
              style: { "--row-top": `${start}px` },
            })
          : null;
      })}
    </ul>
  );
};
