import { createFileRoute } from "@tanstack/react-router";

import { openApi } from "@/agents/api-description";
import { documentResponse } from "@/agents/document-response";

export const Route = createFileRoute("/openapi.json")({
  server: {
    handlers: {
      GET: ({ request }) =>
        documentResponse(
          JSON.stringify(openApi(new URL(request.url).origin)),
          "application/json"
        ),
    },
  },
});
