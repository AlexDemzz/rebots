import { sql } from "drizzle-orm";
import type { AnyColumn } from "drizzle-orm";

/**
 * The place of a row among those of its owner, soonest first. Scheduled work orders by it before
 * it stops at its limit, so everyone's first row goes before anyone's second: an account with
 * thousands of them only makes itself wait.
 */
export const inTurn = (owner: AnyColumn, due: AnyColumn) =>
  sql<number>`row_number() over (partition by ${owner} order by ${due})`.as(
    "turn"
  );
