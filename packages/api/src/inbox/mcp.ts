import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import type { CallToolResult } from "@modelcontextprotocol/server";
import { SOURCE_CLAIM, mcpResourceMetadata } from "@openloops/auth/mcp-grant";
import { z } from "zod";

import { AGENT_RULES } from "./agent-rules";
import { InboxError, toErrorBody } from "./errors";
import { LIMITS, itemInputSchema } from "./item-input";
import type { SourceRow } from "./items";
import type { InboxRuntime } from "./runtime";
import {
  listAnswersQuerySchema,
  listItemsQuerySchema,
  sourceApi,
} from "./source-api";
import { authenticateGrant } from "./sources";
import { TOOLS } from "./tools";

const asResult = (value: unknown): CallToolResult => ({
  content: [{ type: "text", text: JSON.stringify(value) }],
});

// Inbox errors go back as tool results, so the agent reads the fix and retries.
const run = async (work: () => Promise<unknown>): Promise<CallToolResult> => {
  try {
    return asResult(await work());
  } catch (error) {
    if (!(error instanceof InboxError)) {
      throw error;
    }
    return {
      ...asResult(toErrorBody(error)),
      isError: true,
    };
  }
};

const itemIdSchema = z.object({
  id: z.string().min(1).describe("The item id, itm_…"),
});

const createServer = (runtime: InboxRuntime, caller: SourceRow) => {
  const api = sourceApi(runtime, caller);
  const server = new McpServer(
    { name: "openloops", title: "OpenLoops inbox", version: "1.0.0" },
    { instructions: AGENT_RULES }
  );

  server.registerTool(
    TOOLS.fileItems,
    {
      title: "File asks to the owner's inbox",
      description:
        "File one or more asks (question, decision, approval, to-do) to the owner's inbox. One item per ask. Returns each item with its outcome: created, updated, reopened, or already_answered with the owner's answer.",
      inputSchema: z.object({
        items: z.array(itemInputSchema).min(1).max(LIMITS.batch),
      }),
    },
    ({ items }) => run(() => api.fileItems(items))
  );

  server.registerTool(
    TOOLS.listItems,
    {
      title: "List filed items",
      description:
        'List the items this platform filed, oldest first. Use status ["open", "snoozed"] to see what still waits on the owner.',
      inputSchema: listItemsQuerySchema,
      annotations: { readOnlyHint: true },
    },
    (query) => run(() => api.listItems(query))
  );

  server.registerTool(
    TOOLS.listAnswers,
    {
      title: "Pick up answers",
      description:
        "Answered items since a cursor, oldest first, for platforms without a reply webhook. Keep next_cursor and pass it as since next time.",
      inputSchema: listAnswersQuerySchema,
    },
    (query) => run(() => api.listAnswers(query))
  );

  server.registerTool(
    TOOLS.resolveItem,
    {
      title: "Mark an item done",
      description: "Call once you have acted on the owner's answer.",
      inputSchema: itemIdSchema,
      annotations: { idempotentHint: true },
    },
    ({ id }) => run(() => api.resolveItem(id))
  );

  server.registerTool(
    TOOLS.withdrawItem,
    {
      title: "Withdraw an ask",
      description:
        "Call when an ask no longer matters. A pending answer delivery is cancelled.",
      inputSchema: itemIdSchema,
      annotations: { idempotentHint: true },
    },
    ({ id }) => run(() => api.withdrawItem(id))
  );

  return server;
};

// Verifies the OAuth access token and serves the request with its claims, or
// answers with the challenge that starts the OAuth flow.
export type VerifyOAuth = (
  request: Request,
  serve: (claims: Record<string, unknown>) => Promise<Response>
) => Promise<Response>;

const unauthorized = (runtime: InboxRuntime, error: InboxError) =>
  Response.json(toErrorBody(error), {
    status: error.status,
    headers: {
      "www-authenticate": `Bearer error="invalid_token", resource_metadata="${mcpResourceMetadata(runtime.baseUrl)}"`,
    },
  });

const serveSource = async (
  runtime: InboxRuntime,
  request: Request,
  findCaller: () => Promise<SourceRow>
) => {
  let caller: SourceRow;
  try {
    caller = await findCaller();
  } catch (error) {
    if (error instanceof InboxError) {
      return unauthorized(runtime, error);
    }
    throw error;
  }
  return createMcpHandler(() => createServer(runtime, caller)).fetch(request);
};

export const handleMcp = (
  runtime: InboxRuntime,
  request: Request,
  verifyOAuth: VerifyOAuth
): Promise<Response> =>
  verifyOAuth(request, (claims) =>
    serveSource(runtime, request, () =>
      authenticateGrant(
        runtime.db,
        { userId: claims.sub, sourceId: claims[SOURCE_CLAIM] },
        runtime.now()
      )
    )
  );
