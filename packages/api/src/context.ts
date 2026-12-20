import type { Session } from "@openloops/auth";
import type { Database } from "@openloops/db";

export type Context = {
  session: Session | null;
  db: Database;
};
