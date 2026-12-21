import type { InboxDatabase } from "@rebots/db";

export interface InboxRuntime {
  db: InboxDatabase;
  baseUrl: string;
  masterSecret: string;
  fetch: typeof fetch;
  now: () => Date;
  waitUntil: (promise: Promise<unknown>) => void;
}
