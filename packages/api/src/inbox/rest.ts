import { z } from "zod";

import { attemptDelivery } from "./deliveries";
import { InboxError } from "./errors";
import {
  fileRequestSchema,
  findBundledAsks,
  normalizeItem,
} from "./item-input";
import {
  fileItem,
  getSourceItem,
  listAnswers,
  listSourceItems,
  resolveItem,
  withdrawItem,
} from "./items";
import type { FileOutcome, SourceRow } from "./items";
import { notifyNewItems } from "./notify";
import { toPublicItem } from "./public";
import type { ItemRow } from "./public";
import type { InboxRuntime } from "./runtime";
import { mapSequentially } from "./sequential";
import { authenticateSource } from "./sources";

const MAX_BODY_BYTES = 256 * 1024;

const ITEM_PATH =
  /^\/api\/v1\/items\/(?<id>[\w-]+)(?:\/(?<verb>resolve|withdraw))?$/u;

const listQuerySchema = z.object({
  status: z
    .string()
    .optional()
    .transform((value) =>
      value
        ?.split(",")
        .map((part) => part.trim())
        .filter(Boolean)
    ),
  bot: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

const answersQuerySchema = z.object({
  since: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });

const errorResponse = (error: InboxError): Response =>
  json(
    {
      error: {
        code: error.code,
        message: error.message,
        ...(error.hint ? { hint: error.hint } : {}),
        ...(error.details === undefined ? {} : { details: error.details }),
      },
    },
    error.status
  );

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

const parseSince = (value: string | undefined): Date => {
  if (!value) {
    return new Date(0);
  }
  const asNumber = Number(value);
  const date = Number.isFinite(asNumber) ? new Date(asNumber) : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new InboxError(
      "invalid_request",
      "since must be a cursor from a previous response or an ISO date"
    );
  }
  return date;
};

const fileItems = async (runtime: InboxRuntime, request: Request) => {
  const now = runtime.now();
  const owner = await authenticateSource(
    runtime.db,
    request.headers.get("authorization"),
    now
  );
  const parsed = fileRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    throw new InboxError(
      "invalid_request",
      "The item does not match the contract",
      {
        hint: "See the onboarding page for the item format.",
        details: z.treeifyError(parsed.error),
      }
    );
  }

  const inputs = Array.isArray(parsed.data) ? parsed.data : [parsed.data];
  for (const [index, input] of inputs.entries()) {
    const problem = findBundledAsks(input);
    if (problem) {
      throw new InboxError("bundled_asks", problem.message, {
        hint: "One item = one ask. Send several items in one request as a JSON array.",
        details: { index, path: problem.path },
      });
    }
  }

  const results: { outcome: FileOutcome; item: ItemRow }[] =
    await mapSequentially(inputs, (input) =>
      fileItem(runtime.db, owner, normalizeItem(input))
    );

  const fresh = results
    .filter(
      (result) => result.outcome === "created" || result.outcome === "reopened"
    )
    .map((result) => result.item);
  runtime.waitUntil(
    notifyNewItems(
      { db: runtime.db, fetch: runtime.fetch, baseUrl: runtime.baseUrl },
      owner.userId,
      owner.name,
      fresh
    )
  );

  const anyCreated = results.some((result) => result.outcome === "created");
  if (Array.isArray(parsed.data)) {
    return json(
      {
        items: results.map((result) => ({
          outcome: result.outcome,
          item: toPublicItem(result.item, runtime.baseUrl),
        })),
      },
      anyCreated ? 201 : 200
    );
  }
  const [only] = results;
  return json(
    {
      outcome: only?.outcome,
      item: only ? toPublicItem(only.item, runtime.baseUrl) : null,
    },
    anyCreated ? 201 : 200
  );
};

const replyMode = (owner: SourceRow) => {
  if (!owner.replyUrl) {
    return "pull";
  }
  return owner.replyDisabledAt ? "paused" : "webhook";
};

const routeItem = async (
  runtime: InboxRuntime,
  owner: SourceRow,
  target: { id: string; verb: string | undefined; method: string }
): Promise<Response | null> => {
  const { id, verb, method } = target;
  if (!verb && method === "GET") {
    return json({
      item: toPublicItem(
        await getSourceItem(runtime.db, owner.id, id),
        runtime.baseUrl
      ),
    });
  }
  if (verb === "resolve" && method === "POST") {
    return json({
      item: toPublicItem(
        await resolveItem(runtime.db, owner.id, id, runtime.now()),
        runtime.baseUrl
      ),
    });
  }
  if (verb === "withdraw" && method === "POST") {
    return json({
      item: toPublicItem(
        await withdrawItem(runtime.db, owner.id, id),
        runtime.baseUrl
      ),
    });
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

  if (pathname === "/api/v1/items" && method === "POST") {
    return fileItems(runtime, request);
  }

  const owner = await authenticateSource(
    runtime.db,
    request.headers.get("authorization"),
    runtime.now()
  );

  if (pathname === "/api/v1/whoami" && method === "GET") {
    return json({
      source: { id: owner.id, name: owner.name },
      replies: replyMode(owner),
    });
  }

  if (pathname === "/api/v1/items" && method === "GET") {
    const query = listQuerySchema.parse(Object.fromEntries(url.searchParams));
    const rows = await listSourceItems(runtime.db, owner.id, {
      statuses: query.status,
      bot: query.bot,
      limit: query.limit,
    });
    return json({
      items: rows.map((row) => toPublicItem(row, runtime.baseUrl)),
    });
  }

  if (pathname === "/api/v1/answers" && method === "GET") {
    const query = answersQuerySchema.parse(
      Object.fromEntries(url.searchParams)
    );
    const rows = await listAnswers(runtime.db, {
      sourceId: owner.id,
      since: parseSince(query.since),
      limit: query.limit,
      now: runtime.now(),
    });
    const last = rows.at(-1);
    return json({
      items: rows.map((row) => toPublicItem(row, runtime.baseUrl)),
      next_cursor: last?.answeredAt
        ? String(last.answeredAt.getTime())
        : (query.since ?? null),
    });
  }

  const { id, verb } = pathname.match(ITEM_PATH)?.groups ?? {};
  if (id) {
    const response = await routeItem(runtime, owner, { id, verb, method });
    if (response) {
      return response;
    }
  }

  return json(
    {
      error: {
        code: "not_found",
        message: `No route for ${method} ${pathname}`,
      },
    },
    404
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
