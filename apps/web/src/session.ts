import type { Session } from "@rebots/auth";

import { createAuth } from "./services";

const lookups = new WeakMap<Request, Promise<Session | null>>();

const lookUp = async (request: Request): Promise<Session | null> => {
  const auth = await createAuth();
  return auth.api.getSession({ headers: request.headers });
};

/** Who sent the request. Looked up once per request: a page render asks several times. */
export const getSession = (request: Request): Promise<Session | null> => {
  const pending = lookups.get(request) ?? lookUp(request);
  lookups.set(request, pending);
  return pending;
};
