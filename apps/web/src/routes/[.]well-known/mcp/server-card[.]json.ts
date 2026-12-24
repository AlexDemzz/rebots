import { createFileRoute } from "@tanstack/react-router";

import { mcpServerCard } from "@/agents/api-description";
import { documentResponse } from "@/agents/document-response";

export const Route = createFileRoute("/.well-known/mcp/server-card.json")({
  server: {
    handlers: {
      GET: ({ request }) =>
        documentResponse(
          JSON.stringify(mcpServerCard(new URL(request.url).origin)),
          "application/json"
        ),
    },
  },
});
