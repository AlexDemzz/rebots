import type { TableBlock as TableBlockData } from "@openloops/db/inbox-types";

import { DataTable } from "./data-table";

export const TableBlock = ({ block }: { block: TableBlockData }) => (
  <DataTable
    className="ring-foreground/10 rounded-lg ring-1"
    columns={block.columns}
    rows={block.rows}
  />
);
