import { handleInboxApi } from "@openloops/api/inbox/rest";
import { createFileRoute } from "@tanstack/react-router";

import { createInboxRuntime } from "../../../inbox-runtime";

const handler = ({ request }: { request: Request }) =>
  handleInboxApi(createInboxRuntime(), request);

export const Route = createFileRoute("/api/v1/$")({
  server: {
    handlers: {
      GET: handler,
      POST: handler,
    },
  },
});
