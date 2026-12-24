import { createFileRoute } from "@tanstack/react-router";

import { documentResponse } from "@/agents/document-response";
import { siteMarkdown } from "@/agents/site-markdown";

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: ({ request }) =>
        documentResponse(
          siteMarkdown(new URL(request.url).origin),
          "text/plain; charset=utf-8"
        ),
    },
  },
});
