import { handleMcp } from "@rebots/api/inbox/mcp";
import { mcpAccess } from "@rebots/auth/mcp-access";
import { createFileRoute } from "@tanstack/react-router";

import { ENV } from "../env.server";
import { createInboxRuntime } from "../inbox-runtime";
import { createAuth } from "../services";

const handler = async ({ request }: { request: Request }) =>
  handleMcp(
    createInboxRuntime(),
    request,
    mcpAccess(await createAuth(), ENV.BETTER_AUTH_URL)
  );

export const Route = createFileRoute("/mcp")({
  server: {
    handlers: {
      GET: handler,
      POST: handler,
      DELETE: handler,
    },
  },
});
