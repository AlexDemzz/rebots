import type { TableBlock as TableBlockData } from "@rebots/db/inbox-types";

import { DataTable } from "./data-table";

export const TableBlock = ({ block }: { block: TableBlockData }) => (
  <DataTable
    className="ring-foreground/10 rounded-2xl ring-1"
    label={`Table: ${block.columns.filter(Boolean).join(", ")}`}
    columns={block.columns}
    rows={block.rows}
  />
);
