import { ItemActions } from "@rebots/ui/components/item";
import { IconChevronRight } from "@tabler/icons-react";

/** The end of a row that leads to a page: how many things wait there, if any, and the chevron. */
export const RowEnd = ({
  count,
  label,
}: {
  count: number;
  /** The count in words, for who can't see what it counts. */
  label: string;
}) => (
  <ItemActions>
    {count > 0 ? (
      <>
        <span
          aria-hidden
          className="text-muted-foreground text-sm tabular-nums"
        >
          {count}
        </span>
        <span className="sr-only">{label}</span>
      </>
    ) : null}
    <IconChevronRight
      aria-hidden
      className="text-muted-foreground size-4 rtl:rotate-180"
    />
  </ItemActions>
);
