import type { InboxRuntime } from "@openloops/api/inbox/runtime";
import type { Database } from "@openloops/db";
import { waitUntil } from "cloudflare:workers";

import { ENV } from "./env.server";
import { getDb } from "./services";

export const createInboxRuntime = (db: Database = getDb()): InboxRuntime => ({
  db,
  baseUrl: ENV.BETTER_AUTH_URL,
  masterSecret: ENV.OPENLOOPS_ENCRYPTION_KEY,
  fetch: (input, init) => fetch(input, init),
  now: () => new Date(),
  waitUntil,
});
