import type { Session } from "@openloops/auth";
import type { Database } from "@openloops/db";

import type { InboxRuntime } from "./inbox/runtime";

export interface Context {
  session: Session | null;
  db: Database;
  inbox: InboxRuntime;
}
