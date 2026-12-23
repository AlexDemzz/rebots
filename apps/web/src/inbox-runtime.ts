import type { InboxRuntime, RateLimit } from "@rebots/api/inbox/runtime";
import type { Database } from "@rebots/db";
import { waitUntil } from "cloudflare:workers";

import { ENV } from "./env.server";
import { getDb } from "./services";

const allow = async (limit: RateLimit, key: string) => {
  const limiters = {
    mcp: ENV.MCP_LIMIT,
    api: ENV.API_LIMIT,
    outbound: ENV.OUTBOUND_LIMIT,
  };
  try {
    const { success } = await limiters[limit].limit({ key });
    return success;
  } catch (error) {
    // A limiter that is down must not take the inbox down with it.
    console.error(`The ${limit} limit can't be read`, error);
    return true;
  }
};

export const createInboxRuntime = (db: Database = getDb()): InboxRuntime => ({
  db,
  baseUrl: ENV.BETTER_AUTH_URL,
  masterSecret: ENV.REBOTS_ENCRYPTION_KEY,
  fetch: (input, init) => fetch(input, init),
  now: () => new Date(),
  waitUntil,
  allow,
});
