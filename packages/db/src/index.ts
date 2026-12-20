import { drizzle } from "drizzle-orm/d1";
import type { SQLiteAsyncDatabase } from "drizzle-orm/sqlite-core";

import type { DatabaseConfig } from "./config";
import { relations } from "./relations";

export const createDb = (env: DatabaseConfig) => drizzle(env.DB, { relations });

export type Database = ReturnType<typeof createDb>;

export type InboxDatabase = SQLiteAsyncDatabase<
  "async",
  unknown,
  typeof relations
>;
