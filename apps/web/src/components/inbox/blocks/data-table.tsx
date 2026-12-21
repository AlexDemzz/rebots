import type { TableCell } from "@rebots/db/inbox-types";
import { cn } from "@rebots/ui/lib/utils";

const formatCell = (cell: TableCell) => {
  if (cell === null) {
    return "–";
  }
  return typeof cell === "number" ? cell.toLocaleString() : cell;
};

// A date, an amount or an id stays on one line; longer text may wrap, and break inside a
// word when it has to.
const SHORT_CELL = 12;
const wrapOf = (cell: TableCell) =>
  typeof cell === "number" || (cell?.length ?? 0) <= SHORT_CELL
    ? "whitespace-nowrap"
    : "[overflow-wrap:anywhere]";

export const DataTable = ({
  className,
  label,
  columns,
  rows,
}: {
  className?: string;
  /** Names the table for assistive tech, which reaches it as a region that can scroll. */
  label: string;
  columns: string[];
  rows: TableCell[][];
}) => {
  const numeric = columns.map((_, index) =>
    rows.some((row) => typeof row[index] === "number")
  );
  return (
    // Focusable, so a keyboard can scroll a table wider than its pane.
    <section
      aria-label={label}
      tabIndex={0}
      className={cn(
        "outline-ring overflow-x-auto overscroll-x-contain focus-visible:outline-2 focus-visible:outline-offset-2",
        className
      )}
    >
      <table className="w-full text-xs tabular-nums">
        <thead>
          <tr className="border-b">
            {columns.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={cn(
                  "text-muted-foreground px-3 py-2 font-medium whitespace-nowrap",
                  numeric[index] ? "text-end" : "text-start"
                )}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, position) => (
            // Rows have no identity of their own and never reorder.
            <tr key={position} className="border-b last:border-b-0">
              {row.map((cell, index) =>
                index === 0 ? (
                  <th
                    key={columns[index]}
                    scope="row"
                    className={cn(
                      "px-3 py-2 text-start font-normal",
                      wrapOf(cell)
                    )}
                  >
                    {formatCell(cell)}
                  </th>
                ) : (
                  <td
                    key={columns[index]}
                    className={cn(
                      "px-3 py-2",
                      wrapOf(cell),
                      numeric[index] ? "text-end" : "text-start"
                    )}
                  >
                    {formatCell(cell)}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};
