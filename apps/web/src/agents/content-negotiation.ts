import { mcpResource } from "@rebots/auth/mcp-grant";

import { LLMS_TXT_PATH, OPENAPI_PATH } from "./paths";
import { siteMarkdown } from "./site-markdown";

type Fetch = (request: Request) => Response | Promise<Response>;

const HTML = "text/html";
const JSON_TYPE = "application/json";
const MARKDOWN = "text/markdown";

const NOT_FOUND = 404;

/** What programs call, with a token or a session. */
export const API_PATH = /^\/(?:api|mcp)(?:\/|$)/u;

/** The endpoints that read `Accept` themselves: MCP, Better Auth, tRPC and TanStack Start's server functions. */
const ENDPOINT = /^\/(?:mcp$|api\/auth\/|api\/trpc\/|_serverFn\/)/u;

/** How much `Accept` wants one media type: its `q`, or 0 when it doesn't name it. */
const qualityOf = (accept: string, type: string) => {
  for (const range of accept.toLowerCase().split(",")) {
    const [name, ...parameters] = range.split(";").map((part) => part.trim());
    if (name === type) {
      const quality = parameters.find((part) => part.startsWith("q="));
      return quality === undefined ? 1 : Number(quality.slice(2)) || 0;
    }
  }
  return 0;
};

/** A wildcard asks for nothing in particular, so a browser, which never names Markdown or JSON, keeps the page. */
const prefers = (request: Request, type: string) => {
  const accept = request.headers.get("accept") ?? "";
  const quality = qualityOf(accept, type);
  return quality > 0 && quality >= qualityOf(accept, HTML);
};

/**
 * TanStack Start answers 406 before it looks for the page when `Accept` names neither HTML nor
 * everything, so a client that only reads Markdown would never learn that a page is missing.
 */
const asPageRequest = (request: Request) => {
  const accept = request.headers.get("accept") ?? "*/*";
  if (
    ENDPOINT.test(new URL(request.url).pathname) ||
    qualityOf(accept, HTML) > 0 ||
    qualityOf(accept, "*/*") > 0
  ) {
    return request;
  }
  const headers = new Headers(request.headers);
  headers.set("accept", HTML);
  return new Request(request.url, {
    method: request.method,
    headers,
    signal: request.signal,
  });
};

/** So that a cache never hands one format to a client that asked for the other. */
const varied = (response: Response) => {
  const copy = new Response(response.body, response);
  copy.headers.append("vary", "Accept");
  return copy;
};

const markdown = (body: string, init?: ResponseInit) =>
  varied(
    new Response(body, {
      ...init,
      headers: { "content-type": `${MARKDOWN}; charset=utf-8` },
    })
  );

const missingMarkdown = (origin: string) => `# Nothing at this address

The link may be old, or missing a letter.

- [What Re:bots is, and every page of the site](${origin}${LLMS_TXT_PATH})
- [Sitemap](${origin}/sitemap.xml)
- [Connect an agent](${origin}/connect)
- [Home page](${origin}/)
`;

/** RFC 9457 problem details. */
const missingProblem = (origin: string) =>
  Response.json(
    {
      type: "about:blank",
      title: "Not Found",
      status: NOT_FOUND,
      detail: "There is nothing at this address.",
      code: "not_found",
      hint: `The public API is the MCP server at ${mcpResource(origin)}. ${origin}${OPENAPI_PATH} describes it.`,
      docs: `${origin}/connect`,
    },
    {
      status: NOT_FOUND,
      headers: { "content-type": "application/problem+json" },
    }
  );

/**
 * A browser names HTML when it opens a page. curl or a script takes anything, and a page is of no
 * use to it.
 */
const wantsPage = (request: Request) =>
  qualityOf(request.headers.get("accept") ?? "", HTML) > 0 &&
  !prefers(request, JSON_TYPE);

const missing = async (request: Request, page: Response) => {
  const { origin, pathname } = new URL(request.url);
  const isMarkdown = prefers(request, MARKDOWN);
  if (!isMarkdown && !API_PATH.test(pathname) && wantsPage(request)) {
    return varied(page);
  }
  // The page is still being rendered: nobody will read the rest.
  await page.body?.cancel();
  return isMarkdown
    ? markdown(missingMarkdown(origin), { status: NOT_FOUND })
    : varied(missingProblem(origin));
};

/** An API's own 404, such as tRPC's, already says what is missing. */
const isMissingPage = (response: Response) =>
  response.status === NOT_FOUND &&
  (response.headers.get("content-type") ?? "").startsWith(HTML);

/**
 * Answers in the format the request's `Accept` names (https://acceptmarkdown.com): the home page
 * is also Markdown, and a missing page also says so in Markdown or JSON.
 */
export const withContentNegotiation =
  (fetch: Fetch): Fetch =>
  async (request) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return fetch(request);
    }
    const { origin, pathname } = new URL(request.url);
    const isHome = pathname === "/";
    if (isHome && prefers(request, MARKDOWN)) {
      return markdown(siteMarkdown(origin));
    }
    const response = await fetch(asPageRequest(request));
    if (isMissingPage(response)) {
      return missing(request, response);
    }
    return isHome ? varied(response) : response;
  };
