import { requireMcpAuth } from "@better-auth/mcp";
import { handleMcp } from "@openloops/api/inbox/mcp";
import { mcpResource } from "@openloops/auth/mcp-grant";
import { createFileRoute } from "@tanstack/react-router";

import { ENV } from "../env.server";
import { createInboxRuntime } from "../inbox-runtime";
import { createAuth } from "../services";

const handler = async ({ request }: { request: Request }) => {
  const auth = await createAuth();
  return handleMcp(createInboxRuntime(), request, (oauthRequest, serve) =>
    requireMcpAuth(auth, (_verified, claims) => serve(claims), {
      resource: mcpResource(ENV.BETTER_AUTH_URL),
    })(oauthRequest)
  );
};

export const Route = createFileRoute("/mcp")({
  server: {
    handlers: {
      GET: handler,
      POST: handler,
      DELETE: handler,
    },
  },
});
