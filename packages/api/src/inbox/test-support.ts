import path from "node:path";

import { createClient } from "@libsql/client";
import type { InStatement } from "@libsql/client";
import type { InboxDatabase } from "@rebots/db";
import { relations } from "@rebots/db/relations";
import { user } from "@rebots/db/schema/auth";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

import type { InboxRuntime, RateLimit } from "./runtime";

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
  let beforeUpdate: (() => Promise<unknown>) | undefined;
  const client = new Proxy(createClient({ url: ":memory:" }), {
    get(target, key) {
      if (key === "execute") {
        return async (statement: InStatement) => {
          const query =
            typeof statement === "string" ? statement : statement.sql;
          if (beforeUpdate && query.startsWith("update")) {
            const run = beforeUpdate;
            beforeUpdate = undefined;
            await run();
          }
          return target.execute(statement);
        };
      }
      const value: unknown = Reflect.get(target, key);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  const libsql = drizzle({ client, relations });
  await migrate(libsql, { migrationsFolder });
  const db: InboxDatabase = libsql;
  await db
    .insert(user)
    .values({ id: "usr_1", name: "Owner", email: "owner@example.test" });

  let clock = new Date();
  const pending: Promise<unknown>[] = [];
  const requests: RecordedRequest[] = [];
  let respond = acceptEverything;
  const spent = new Set<RateLimit>();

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
    allow: (limit) => Promise.resolve(!spent.has(limit)),
  };

  return {
    runtime,
    requests,
    respondWith(handler: (request: RecordedRequest) => Response) {
      respond = handler;
    },
    /** Runs this just before the next UPDATE reaches the database, as a request that got there first. */
    beforeNextUpdate(run: () => Promise<unknown>) {
      beforeUpdate = run;
    },
    /** From here on, this limit is reached. */
    spend(limit: RateLimit) {
      spent.add(limit);
    },
    advance(ms: number) {
      clock = new Date(clock.getTime() + ms);
    },
    async settle() {
      await Promise.allSettled(pending.splice(0));
    },
  };
};
