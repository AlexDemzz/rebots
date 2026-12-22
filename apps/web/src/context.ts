import type { Context as ApiContext } from "@rebots/api/context";

import { createInboxRuntime } from "./inbox-runtime";
import { getDb } from "./services";
import { getSession } from "./session";

export const createContext = async ({
  req,
}: {
  req: Request;
}): Promise<ApiContext> => {
  const db = getDb();
  return {
    db,
    session: await getSession(req),
    inbox: createInboxRuntime(db),
  };
};

export type Context = Awaited<ReturnType<typeof createContext>>;
