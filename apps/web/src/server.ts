import { runScheduledWork } from "@rebots/api/inbox/jobs";
import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

import { createInboxRuntime } from "./inbox-runtime";

const WWW_PREFIX = "www.";

const entry = createServerEntry({
  fetch(request, opts) {
    const url = new URL(request.url);
    if (url.hostname.startsWith(WWW_PREFIX)) {
      url.hostname = url.hostname.slice(WWW_PREFIX.length);
      return Response.redirect(url.toString(), 301);
    }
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
