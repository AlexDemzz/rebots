import type { ItemBlock } from "@rebots/db/inbox-types";
import { View } from "react-native";

import { ChartBlock } from "./chart-block";
import { DataTable } from "./data-table";
import { Later } from "./later";
import { MarkdownText } from "./markdown-text";
import { StatsBlock } from "./stats-block";

const ROW_HEIGHT = 37;

const Block = ({
  block,
  onOpen,
}: {
  block: ItemBlock;
  onOpen: (() => void) | undefined;
}) => {
  switch (block.type) {
    case "markdown": {
      return <MarkdownText text={block.text} />;
    }
    case "stats": {
      return <StatsBlock block={block} />;
    }
    case "chart": {
      return <ChartBlock block={block} onOpen={onOpen} />;
    }
    case "table": {
      return (
        <Later height={(block.rows.length + 1) * ROW_HEIGHT}>
          <DataTable
            label={`Table: ${block.columns.join(", ")}`}
            columns={block.columns}
            rows={block.rows}
            onOpen={onOpen}
          />
        </Later>
      );
    }
    default: {
      return null;
    }
  }
};

/** The evidence a bot attached to its ask, straight on the surface. */
export const ItemBlocks = ({
  blocks,
  onOpen,
}: {
  blocks: ItemBlock[];
  /** Given where a sideways drag means something else: what needs one opens the item instead. */
  onOpen?: () => void;
}) => (
  <View className="gap-5">
    {blocks.map((block, position) => (
      // Blocks have no ids and never reorder: an update replaces the whole list.
      <Block key={position} block={block} onOpen={onOpen} />
    ))}
  </View>
);
