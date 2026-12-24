import { createFileRoute } from "@tanstack/react-router";

import { documentResponse } from "@/agents/document-response";

// Public by design: OpenAI reads it to check that the plugin's publisher owns the domain.
const CHALLENGE = "ONTMIHSrkJo9XWD_Yr31MMoIXz_Jb04WXYUho4wF6x4";

export const Route = createFileRoute("/.well-known/openai-apps-challenge")({
  server: {
    handlers: {
      GET: () => documentResponse(CHALLENGE, "text/plain; charset=utf-8"),
    },
  },
});
