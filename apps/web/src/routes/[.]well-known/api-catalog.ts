import { createFileRoute } from "@tanstack/react-router";

import { apiCatalog } from "@/agents/api-description";
import { documentResponse } from "@/agents/document-response";

export const Route = createFileRoute("/.well-known/api-catalog")({
  server: {
    handlers: {
      GET: ({ request }) =>
        documentResponse(
          JSON.stringify(apiCatalog(new URL(request.url).origin)),
          'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"'
        ),
    },
  },
});
