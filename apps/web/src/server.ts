import { runScheduledWork } from "@rebots/api/inbox/jobs";
import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

import { createInboxRuntime } from "./inbox-runtime";

const WWW_PREFIX = "www.";

// Every page the Worker renders, the inbox and the sign-in included: never framed (an
// answer is one click or one key), never sniffed, and only reached over HTTPS.
const SECURITY_HEADERS = {
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
};

const withSecurityHeaders = (response: Response) => {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(name)) {
      headers.set(name, value);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};

const entry = createServerEntry({
  async fetch(request, opts) {
    const url = new URL(request.url);
    if (url.hostname.startsWith(WWW_PREFIX)) {
      url.hostname = url.hostname.slice(WWW_PREFIX.length);
      return Response.redirect(url.toString(), 301);
    }
    return withSecurityHeaders(await handler.fetch(request, opts));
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
