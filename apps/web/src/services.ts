import { createAuth as createConfiguredAuth } from "@openloops/auth";
import { createDb } from "@openloops/db";
import type { Database } from "@openloops/db";

import { ENV } from "./env.server";
import { sendSignInCode } from "./sign-in-email";

export const getDb = (): Database => createDb(ENV);
export const createAuth = async (database?: Database) =>
  createConfiguredAuth(ENV, database ?? (await getDb()), sendSignInCode);
