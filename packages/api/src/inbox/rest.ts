import { z } from "zod";

import { AGENT_RULES } from "./agent-rules";
import { attemptDelivery } from "./deliveries";
import { InboxError, toErrorBody } from "./errors";
import { fileRequestSchema } from "./item-input";
import { getSourceItem } from "./items";
import type { SourceRow } from "./items";
import { toPublicItem } from "./public";
import type { InboxRuntime } from "./runtime";
import {
  listAnswersQuerySchema,
  listItemsQuerySchema,
  sourceApi,
} from "./source-api";
import type { SourceApi } from "./source-api";
import { authenticateSource } from "./sources";
import { TOOLS } from "./tools";

const MAX_BODY_BYTES = 256 * 1024;

const ITEM_PATH =
  /^\/api\/v1\/items\/(?<id>[\w-]+)(?:\/(?<verb>resolve|withdraw))?$/u;

const ROUTES = {
  [TOOLS.fileItems]: "POST /api/v1/items",
  [TOOLS.listItems]: "GET /api/v1/items?status=open,snoozed&bot=…&limit=…",
  [TOOLS.listAnswers]: "GET /api/v1/answers?since=…",
  [TOOLS.resolveItem]: "POST /api/v1/items/:id/resolve",
  [TOOLS.withdrawItem]: "POST /api/v1/items/:id/withdraw",
};

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });

const errorResponse = (error: InboxError): Response =>
  json(toErrorBody(error), error.status);

const replyMode = (owner: SourceRow) => {
  if (!owner.replyUrl) {
    return "pull";
  }
  return owner.replyDisabledAt ? "paused" : "webhook";
};

const readJson = async (request: Request): Promise<unknown> => {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    throw new InboxError("invalid_request", "Body too large", {
      hint: "Keep each request under 256 KB. Split a large batch into several requests.",
    });
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new InboxError("invalid_request", "Body is not valid JSON");
  }
};

const searchParams = (url: URL) => {
  const { status, limit, ...rest } = Object.fromEntries(url.searchParams);
  return {
    ...rest,
    status: status
      ?.split(",")
      .map((part) => part.trim())
      .filter(Boolean),
    limit: limit ? Number(limit) : undefined,
  };
};

const postItems = async (api: SourceApi, request: Request) => {
  const parsed = fileRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    throw new InboxError(
      "invalid_request",
      "The item does not match the contract",
      { details: z.treeifyError(parsed.error) }
    );
  }
  const { batch, inputs } = Array.isArray(parsed.data)
    ? { batch: true, inputs: parsed.data }
    : { batch: false, inputs: [parsed.data] };
  const results = await api.fileItems(inputs);
  const status = results.some(({ outcome }) => outcome === "created")
    ? 201
    : 200;
  return json(batch ? { items: results } : results[0], status);
};

const routeItem = async (
  runtime: InboxRuntime,
  owner: SourceRow,
  api: SourceApi,
  { id, verb, method }: { id: string; verb: string | undefined; method: string }
): Promise<Response | null> => {
  if (!verb && method === "GET") {
    return json({
      item: toPublicItem(
        await getSourceItem(runtime.db, owner.id, id),
        runtime.baseUrl
      ),
    });
  }
  if (verb === "resolve" && method === "POST") {
    return json({ item: await api.resolveItem(id) });
  }
  if (verb === "withdraw" && method === "POST") {
    return json({ item: await api.withdrawItem(id) });
  }
  return null;
};

const route = async (
  runtime: InboxRuntime,
  request: Request
): Promise<Response> => {
  const url = new URL(request.url);
  const { pathname } = url;
  const method = request.method.toUpperCase();
  const owner = await authenticateSource(
    runtime.db,
    request.headers.get("authorization"),
    runtime.now()
  );
  const api = sourceApi(runtime, owner);

  if (pathname === "/api/v1/items" && method === "POST") {
    return postItems(api, request);
  }
  if (pathname === "/api/v1/whoami" && method === "GET") {
    return json({
      source: { id: owner.id, name: owner.name },
      replies: replyMode(owner),
      instructions: AGENT_RULES,
      routes: ROUTES,
    });
  }
  if (pathname === "/api/v1/items" && method === "GET") {
    return json({
      items: await api.listItems(listItemsQuerySchema.parse(searchParams(url))),
    });
  }
  if (pathname === "/api/v1/answers" && method === "GET") {
    return json(
      await api.listAnswers(listAnswersQuerySchema.parse(searchParams(url)))
    );
  }

  const { id, verb } = pathname.match(ITEM_PATH)?.groups ?? {};
  const response = id
    ? await routeItem(runtime, owner, api, { id, verb, method })
    : null;
  return (
    response ??
    errorResponse(
      new InboxError("not_found", `No route for ${method} ${pathname}`)
    )
  );
};

export const handleInboxApi = async (
  runtime: InboxRuntime,
  request: Request
): Promise<Response> => {
  try {
    return await route(runtime, request);
  } catch (error) {
    if (error instanceof InboxError) {
      return errorResponse(error);
    }
    if (error instanceof z.ZodError) {
      return errorResponse(
        new InboxError("invalid_request", "Invalid query parameters", {
          details: z.treeifyError(error),
        })
      );
    }
    throw error;
  }
};

export const scheduleDelivery = (
  runtime: InboxRuntime,
  deliveryId: string,
  notBefore: Date
) => {
  const wait = Math.max(0, notBefore.getTime() - runtime.now().getTime());
  const { promise: elapsed, resolve } = Promise.withResolvers<undefined>();
  setTimeout(resolve, wait + 250);
  runtime.waitUntil(elapsed.then(() => attemptDelivery(runtime, deliveryId)));
};
