import { createFileRoute } from "@tanstack/react-router";

import { createAuth } from "../../services";

// OAuth discovery for MCP clients: Better Auth serves the documents.
export const Route = createFileRoute("/.well-known/$")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await createAuth();
        return auth.handler(request);
      },
    },
  },
});
