import type { InboxDatabase } from "@rebots/db";

/** What is counted by the minute: agent calls by source, app calls and requests to other servers by person. */
export type RateLimit = "mcp" | "api" | "outbound";

export interface InboxRuntime {
  db: InboxDatabase;
  baseUrl: string;
  masterSecret: string;
  fetch: typeof fetch;
  now: () => Date;
  waitUntil: (promise: Promise<unknown>) => void;
  /** Counts one more for `key`, and says whether it is within the limit. */
  allow: (limit: RateLimit, key: string) => Promise<boolean>;
}
