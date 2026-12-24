import { describe, expect, it } from "vitest";

import { withContentNegotiation } from "./content-negotiation";

const ORIGIN = "https://rebots.app";
const BROWSER =
  "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,*/*;q=0.8";

const html = (body: string, status = 200) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8" },
  });

/** TanStack Start: API routes first, then a 406 for a client that takes no HTML, then the pages. */
const start = (request: Request) => {
  const { pathname } = new URL(request.url);
  const accept = request.headers.get("accept") ?? "*/*";
  if (pathname === "/mcp" || pathname.startsWith("/_serverFn/")) {
    return Response.json({ accept });
  }
  if (pathname.startsWith("/api/trpc/")) {
    return Response.json({ error: "No procedure found" }, { status: 404 });
  }
  if (!/text\/html|\*\/\*/u.test(accept)) {
    return Response.json(
      { error: "Only HTML requests are supported here" },
      { status: 406 }
    );
  }
  return pathname === "/" || pathname === "/connect"
    ? html(`<h1>${pathname}</h1>`)
    : html("<h1>Nothing at this address</h1>", 404);
};

const site = withContentNegotiation(start);

const get = (path: string, accept?: string) =>
  site(new Request(`${ORIGIN}${path}`, { headers: accept ? { accept } : {} }));

describe("the home page", () => {
  it.each([
    "text/markdown",
    "text/markdown, text/html, */*",
    "text/html;q=0.5, text/markdown;q=0.9",
  ])("is Markdown for %s", async (accept) => {
    const response = await get("/", accept);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe(
      "text/markdown; charset=utf-8"
    );
    expect(response.headers.get("vary")).toBe("Accept");
    await expect(response.text()).resolves.toContain(`${ORIGIN}/mcp`);
  });

  it.each([
    BROWSER,
    "*/*",
    "application/json",
    "text/markdown;q=0, text/html",
    "text/html, text/markdown;q=0.5",
    undefined,
  ])("is the page for %s", async (accept) => {
    const response = await get("/", accept);

    expect(response.headers.get("vary")).toBe("Accept");
    await expect(response.text()).resolves.toBe("<h1>/</h1>");
  });
});

describe("a missing page", () => {
  it.each(["/nope", "/api/v1/items"])(
    "says so in Markdown at %s, with where to go next",
    async (path) => {
      const response = await get(path, "text/markdown");

      expect(response.status).toBe(404);
      expect(response.headers.get("content-type")).toContain("text/markdown");
      expect(response.headers.get("vary")).toBe("Accept");
      await expect(response.text()).resolves.toContain(`${ORIGIN}/llms.txt`);
    }
  );

  it.each([
    ["/nope", "application/json"],
    ["/nope", "*/*"],
    ["/nope", undefined],
    ["/api/v1/items", "*/*"],
    ["/api/v1/items", "application/json"],
    ["/api/v1/items", BROWSER],
  ])("is a JSON problem at %s for %s", async (path, accept) => {
    const response = await get(path, accept);

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toBe(
      "application/problem+json"
    );
    await expect(response.json()).resolves.toMatchObject({
      status: 404,
      code: "not_found",
    });
  });

  it("stays a page in a browser", async () => {
    const response = await get("/nope", BROWSER);

    expect(response.status).toBe(404);
    await expect(response.text()).resolves.toContain("<h1>");
  });
});

describe("everything else", () => {
  it("serves an existing page to a client that takes no HTML", async () => {
    const response = await get("/connect", "text/markdown");

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe("<h1>/connect</h1>");
  });

  it("keeps the error an API wrote itself", async () => {
    const response = await get("/api/trpc/nope", "text/markdown");

    await expect(response.json()).resolves.toStrictEqual({
      error: "No procedure found",
    });
  });

  it.each(["/mcp", "/_serverFn/abc"])(
    "hands %s the Accept its caller sent",
    async (path) => {
      const response = await get(path, "text/event-stream");

      await expect(response.json()).resolves.toStrictEqual({
        accept: "text/event-stream",
      });
    }
  );

  it("doesn't negotiate a write", async () => {
    const response = await site(
      new Request(ORIGIN, {
        method: "POST",
        headers: { accept: "text/markdown, */*" },
      })
    );

    await expect(response.text()).resolves.toBe("<h1>/</h1>");
  });
});
