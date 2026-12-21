import { createAuth as createConfiguredAuth } from "@rebots/auth";
import { createDb } from "@rebots/db";
import type { Database } from "@rebots/db";

import { ENV } from "./env.server";
import { sendSignInCode } from "./sign-in-email";

export const getDb = (): Database => createDb(ENV);
export const createAuth = async (database?: Database) =>
  createConfiguredAuth(ENV, database ?? (await getDb()), sendSignInCode);
