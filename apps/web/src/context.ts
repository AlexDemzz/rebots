import type { Context as ApiContext } from "@openloops/api/context";

import { createInboxRuntime } from "./inbox-runtime";
import { createAuth, getDb } from "./services";

export const createContext = async ({
  req,
}: {
  req: Request;
}): Promise<ApiContext> => {
  const db = getDb();
  const auth = await createAuth(db);
  const session = await auth.api.getSession({ headers: req.headers });
  return { db, session, inbox: createInboxRuntime(db) };
};

export type Context = Awaited<ReturnType<typeof createContext>>;
