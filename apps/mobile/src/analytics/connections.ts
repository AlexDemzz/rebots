import type { SourceListItem } from "@rebots/client/types";

import { count } from "./usage";

type AllowedSource = Pick<SourceListItem, "id" | "allowedAt">;

/** The last "Allow" counted in each source. Two screens can follow the same bot. */
const counted = new Map<string, number>();

/**
 * Counts each source whose owner let a bot in since `before`, once. The time only goes back when a
 * bot is taken off: the source then shows when the one before it was let in.
 */
export const countConnections = (
  before: readonly AllowedSource[],
  now: readonly AllowedSource[]
) => {
  const earlier = new Map(before.map((source) => [source.id, source]));
  for (const { id, allowedAt } of now) {
    const known = Math.max(
      earlier.get(id)?.allowedAt?.getTime() ?? 0,
      counted.get(id) ?? 0
    );
    const at = allowedAt?.getTime() ?? 0;
    if (at > known) {
      counted.set(id, at);
      count("agent_connected", {});
    }
  }
};
