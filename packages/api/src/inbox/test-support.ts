import path from "node:path";

import { createClient } from "@libsql/client";
import type { InboxDatabase } from "@openloops/db";
import { relations } from "@openloops/db/relations";
import { user } from "@openloops/db/schema/auth";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

import type { InboxRuntime } from "./runtime";

const migrationsFolder = path.join(
  import.meta.dirname,
  "../../../db/src/migrations"
);

export interface RecordedRequest {
  url: string;
  headers: Record<string, string>;
  body: string;
}

const acceptEverything: (request: RecordedRequest) => Response = () =>
  new Response(null, { status: 202 });

export const createTestRuntime = async () => {
  const libsql = drizzle({
    client: createClient({ url: ":memory:" }),
    relations,
  });
  await migrate(libsql, { migrationsFolder });
  const db: InboxDatabase = libsql;
  await db
    .insert(user)
    .values({ id: "usr_1", name: "Owner", email: "owner@example.test" });

  let clock = new Date();
  const pending: Promise<unknown>[] = [];
  const requests: RecordedRequest[] = [];
  let respond = acceptEverything;

  const fakeFetch: typeof fetch = (input, init) => {
    const recorded: RecordedRequest = {
      url: String(input),
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
      body: String(init?.body ?? ""),
    };
    requests.push(recorded);
    return Promise.resolve(respond(recorded));
  };

  const runtime: InboxRuntime = {
    db,
    baseUrl: "https://inbox.example.test",
    masterSecret: "test-master-secret-that-is-long-enough",
    fetch: fakeFetch,
    now: () => clock,
    waitUntil: (promise) => {
      pending.push(promise);
    },
  };

  return {
    runtime,
    requests,
    respondWith(handler: (request: RecordedRequest) => Response) {
      respond = handler;
    },
    advance(ms: number) {
      clock = new Date(clock.getTime() + ms);
    },
    async settle() {
      await Promise.allSettled(pending.splice(0));
    },
  };
};
