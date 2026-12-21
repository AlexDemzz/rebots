import type { InboxRuntime } from "@rebots/api/inbox/runtime";
import type { Database } from "@rebots/db";
import { waitUntil } from "cloudflare:workers";

import { ENV } from "./env.server";
import { getDb } from "./services";

export const createInboxRuntime = (db: Database = getDb()): InboxRuntime => ({
  db,
  baseUrl: ENV.BETTER_AUTH_URL,
  masterSecret: ENV.REBOTS_ENCRYPTION_KEY,
  fetch: (input, init) => fetch(input, init),
  now: () => new Date(),
  waitUntil,
});
