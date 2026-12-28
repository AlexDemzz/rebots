import type { ItemBlock } from "@rebots/db/inbox-types";
import { Skeleton } from "@rebots/ui/components/skeleton";
import { Suspense, lazy, use } from "react";

import { ChartRenderer } from "./chart-renderer";
import { MarkdownText } from "./markdown-text";
import { StatsBlock } from "./stats-block";
import { TableBlock } from "./table-block";

const LazyChartBlock = lazy(() =>
  import("./chart-block").then((module) => ({ default: module.ChartBlock }))
);

const Block = ({ block }: { block: ItemBlock }) => {
  const renderer = use(ChartRenderer);
  switch (block.type) {
    case "markdown": {
      return <MarkdownText text={block.text} />;
    }
    case "stats": {
      return <StatsBlock block={block} />;
    }
    case "chart": {
      return (
        <Suspense fallback={<Skeleton className="h-60 w-full" />}>
          {renderer ? (
            <renderer.Chart block={block} initialSize={renderer.initialSize} />
          ) : (
            <LazyChartBlock block={block} />
          )}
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
