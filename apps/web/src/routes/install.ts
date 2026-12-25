import { createFileRoute } from "@tanstack/react-router";

import { documentResponse } from "@/agents/document-response";
import { installMarkdown } from "@/agents/install-markdown";

/** Written for the bot that reads it, so it is plain text for a person too. */
export const Route = createFileRoute("/install")({
  server: {
    handlers: {
      GET: ({ request }) =>
        documentResponse(
          installMarkdown(new URL(request.url).origin),
          "text/plain; charset=utf-8"
        ),
    },
  },
});
