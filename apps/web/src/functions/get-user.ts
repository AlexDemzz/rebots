import { signedUpAt } from "@rebots/auth/new-account";
import { createServerFn } from "@tanstack/react-start";

import { authMiddleware } from "@/middleware/auth";

export const getUser = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(({ context: { session } }) =>
    session ? { ...session.user, signedUpAt: signedUpAt(session) } : null
  );
