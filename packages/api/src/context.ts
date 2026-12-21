import type { Session } from "@rebots/auth";
import type { Database } from "@rebots/db";

import type { InboxRuntime } from "./inbox/runtime";

export interface Context {
  session: Session | null;
  db: Database;
  inbox: InboxRuntime;
}
