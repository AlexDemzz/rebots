import { handleMcp } from "@openloops/api/inbox/mcp";
import { createFileRoute } from "@tanstack/react-router";

import { createInboxRuntime } from "../inbox-runtime";

const handler = ({ request }: { request: Request }) =>
  handleMcp(createInboxRuntime(), request);

export const Route = createFileRoute("/mcp")({
  server: {
    handlers: {
      GET: handler,
      POST: handler,
      DELETE: handler,
    },
  },
});
