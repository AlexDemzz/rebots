import type { TableCell } from "@openloops/db/inbox-types";
import { cn } from "@openloops/ui/lib/utils";

const formatCell = (cell: TableCell) => {
  if (cell === null) {
    return "–";
  }
  return typeof cell === "number" ? cell.toLocaleString() : cell;
};

export const DataTable = ({
  className,
  columns,
  rows,
}: {
  className?: string;
  columns: string[];
  rows: TableCell[][];
}) => {
  const numeric = columns.map((_, index) =>
    rows.some((row) => typeof row[index] === "number")
  );
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full text-xs tabular-nums">
        <thead>
          <tr className="border-b">
            {columns.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={cn(
                  "text-muted-foreground px-3 py-2 font-medium",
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
                    className="px-3 py-2 text-start font-normal [overflow-wrap:anywhere]"
                  >
                    {formatCell(cell)}
                  </th>
                ) : (
                  <td
                    key={columns[index]}
                    className={cn(
                      "px-3 py-2 [overflow-wrap:anywhere]",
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
    </div>
  );
};
