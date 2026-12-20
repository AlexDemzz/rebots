import type { ItemBlock } from "@openloops/db/inbox-types";
import { Skeleton } from "@openloops/ui/components/skeleton";
import { Suspense, lazy } from "react";

import { MarkdownBlock } from "./markdown-block";
import { StatsBlock } from "./stats-block";
import { TableBlock } from "./table-block";

const ChartBlock = lazy(() =>
  import("./chart-block").then((module) => ({ default: module.ChartBlock }))
);

const Block = ({ block }: { block: ItemBlock }) => {
  switch (block.type) {
    case "markdown": {
      return <MarkdownBlock block={block} />;
    }
    case "stats": {
      return <StatsBlock block={block} />;
    }
    case "chart": {
      return (
        <Suspense fallback={<Skeleton className="h-60 w-full" />}>
          <ChartBlock block={block} />
        </Suspense>
      );
    }
    case "table": {
      return <TableBlock block={block} />;
    }
    default: {
      return null;
    }
  }
};

export const ItemBlocks = ({ blocks }: { blocks: ItemBlock[] }) => (
  <div className="flex flex-col gap-4">
    {blocks.map((block, position) => (
      // Blocks have no ids and never reorder: an update replaces the whole list.
      <Block key={position} block={block} />
    ))}
  </div>
);
