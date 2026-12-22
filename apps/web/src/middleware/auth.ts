import { createMiddleware } from "@tanstack/react-start";

import { getSession } from "../session";

export const authMiddleware = createMiddleware().server(
  async ({ next, request }) =>
    next({ context: { session: await getSession(request) } })
);
