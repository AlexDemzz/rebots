import { createAuth as createConfiguredAuth } from "@rebots/auth";
import { createDb } from "@rebots/db";
import type { Database } from "@rebots/db";

import { sendCode } from "./code-email";
import { ENV } from "./env.server";

export const getDb = (): Database => createDb(ENV);
export const createAuth = async (database?: Database) =>
  createConfiguredAuth(ENV, database ?? (await getDb()), sendCode);
