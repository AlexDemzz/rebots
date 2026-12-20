import { runScheduledWork } from "@openloops/api/inbox/jobs";
import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

import { createInboxRuntime } from "./inbox-runtime";

const entry = createServerEntry({
  fetch(request, opts) {
    return handler.fetch(request, opts);
  },
});

export default {
  ...entry,
  scheduled(
    _controller: ScheduledController,
    _env: unknown,
    ctx: ExecutionContext
  ) {
    ctx.waitUntil(runScheduledWork(createInboxRuntime()));
  },
};
