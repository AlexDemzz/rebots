import { createFileRoute } from "@tanstack/react-router";

import { apiCatalog } from "@/agents/api-description";
import { documentResponse } from "@/agents/document-response";
import { API_CATALOG_PATH } from "@/agents/paths";

export const Route = createFileRoute("/.well-known/api-catalog")({
  server: {
    handlers: {
      GET: ({ request }) =>
        documentResponse(
          JSON.stringify(apiCatalog(new URL(request.url).origin)),
          'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
          // RFC 9727 asks for it on a HEAD request, which this handler also answers.
          { Link: `<${API_CATALOG_PATH}>; rel="api-catalog"` }
        ),
    },
  },
});
