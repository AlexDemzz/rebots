import { runScheduledWork } from "@rebots/api/inbox/jobs";
import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

import { API_PATH, withContentNegotiation } from "./agents/content-negotiation";
import { ENV } from "./env.server";
import { createInboxRuntime } from "./inbox-runtime";

const WWW_PREFIX = "www.";

/** Sends http:// and www. to the one address of the site. */
const toCanonical = (request: Request): Response | null => {
  const url = new URL(request.url);
  if (
    url.protocol === "http:" &&
    new URL(ENV.BETTER_AUTH_URL).protocol === "https:"
  ) {
    const isPage =
      (request.method === "GET" || request.method === "HEAD") &&
      !API_PATH.test(url.pathname);
    // A redirect would hide that a token or an answer has just travelled in clear.
    if (!isPage) {
      return new Response("Use https://", { status: 403 });
    }
    url.protocol = "https:";
  }
  if (url.hostname.startsWith(WWW_PREFIX)) {
    url.hostname = url.hostname.slice(WWW_PREFIX.length);
  }
  return url.href === new URL(request.url).href
    ? null
    : Response.redirect(url.href, 301);
};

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
    const answer = withContentNegotiation((asked) =>
      handler.fetch(asked, opts)
    );
    return toCanonical(request) ?? withSecurityHeaders(await answer(request));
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
