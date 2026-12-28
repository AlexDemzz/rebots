import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import type { CallToolResult } from "@modelcontextprotocol/server";
import { SOURCE_CLAIM, mcpResourceMetadata } from "@rebots/auth/mcp-grant";
import { z } from "zod";

import {
  ACT_NOW,
  SEVERAL_NAMES,
  AGENT_RULES,
  ANSWERS_ARE_SENT,
  ANSWERS_WAIT,
  ASK_IN_CHAT,
  IF_FILING_FAILS,
  REPLIED_TO_UPDATE,
  UPDATE_POSTED,
  WITHDRAW_BEFORE_ACTING,
  WRITE_BODY,
  answersReady,
} from "./agent-rules";
import { InboxError, toErrorBody } from "./errors";
import { LIMITS, itemInputSchema, updateInputSchema } from "./item-input";
import { canSendReplies } from "./items";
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

const texts = (lines: string[]) =>
  lines.map((text) => ({ type: "text" as const, text }));

// Inbox errors go back as tool results, so the agent reads the fix and retries.
const run = async <T>(
  work: () => Promise<T>,
  present: (value: T) => CallToolResult = asResult
): Promise<CallToolResult> => {
  try {
    return present(await work());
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

const fileItemsInputSchema = z
  .object({
    item: itemInputSchema.optional().describe("One ask to file."),
    items: z
      .array(itemInputSchema)
      .min(1)
      .max(LIMITS.batch)
      .optional()
      .describe("Several asks to file in one call."),
  })
  .superRefine((input, ctx) => {
    if (Boolean(input.item) === Boolean(input.items)) {
      ctx.addIssue({
        code: "custom",
        message: "Pass either item (one ask) or items (a list of asks).",
      });
    }
  });

const createServer = (runtime: InboxRuntime, caller: SourceRow) => {
  const api = sourceApi(runtime, caller);
  const readyFacts = async (bots: string[]) => {
    const waiting = await api.answersReady(bots);
    return waiting.map(({ bot, ready }) => answersReady(bot, ready));
  };
  const server = new McpServer(
    { name: "rebots", title: "Re:bots inbox", version: "1.0.0" },
    { instructions: AGENT_RULES }
  );

  server.registerTool(
    TOOLS.fileItems,
    {
      title: "File asks to the owner's inbox",
      description: `Call this before you ask the owner anything, even a yes or no: it files one ask (item) or a batch of up to 25 (items) to their inbox, one item per ask. For each ask:
1. File it, then write to the owner. ${WRITE_BODY}
2. Ask the same question directly in chat. ${IF_FILING_FAILS}
3. When the owner answers in chat, ${WITHDRAW_BEFORE_ACTING}
Returns each item with its outcome: created, updated, reopened, or already_answered with the owner's answer.`,
      inputSchema: fileItemsInputSchema,
      // Filing a dedupe_key again overwrites the ask that waits under it.
      annotations: {
        title: "File asks to the owner's inbox",
        readOnlyHint: false,
        destructiveHint: true,
        openWorldHint: false,
      },
    },
    ({ item, items }) =>
      run(
        async () => {
          const filed = await api.fileItems(item ? [item] : (items ?? []));
          return {
            filed,
            ready: await readyFacts(filed.map((row) => row.item.bot)),
          };
        },
        ({ filed, ready }) => {
          const { content } = asResult(item ? filed[0] : filed);
          const waits = filed.some(
            ({ outcome }) => outcome !== "already_answered"
          );
          const facts = waits
            ? [
                ASK_IN_CHAT,
                canSendReplies(caller) ? ANSWERS_ARE_SENT : ANSWERS_WAIT,
              ]
            : [];
          return { content: [...content, ...texts([...facts, ...ready])] };
        }
      )
  );

  server.registerTool(
    TOOLS.postUpdate,
    {
      title: "Post an update to the owner's inbox",
      // What goes elsewhere comes first: said last, or in fewer words, Haiku acted without asking more often.
      description: `First, anything that needs the owner's answer or approval goes in ${TOOLS.fileItems}, never here. This tool posts what they asked to receive and only have to read, such as a daily recap. Keep the same series each time: a new edition takes the place of the last.`,
      inputSchema: updateInputSchema,
      // A new edition overwrites the last one.
      annotations: {
        title: "Post an update to the owner's inbox",
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    (input) =>
      run(
        async () => {
          const posted = await api.postUpdate(input);
          return { posted, ready: await readyFacts([posted.bot]) };
        },
        ({ posted, ready }) => ({
          content: [
            ...asResult(posted).content,
            ...texts([UPDATE_POSTED, ...ready]),
          ],
        })
      )
  );

  server.registerTool(
    TOOLS.listItems,
    {
      title: "List filed items",
      description:
        'List the asks this platform filed, oldest first. Use status ["open", "snoozed"] to see what still waits on the owner.',
      inputSchema: listItemsQuerySchema,
      annotations: {
        title: "List filed items",
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    (query) => run(() => api.listItems(query))
  );

  server.registerTool(
    TOOLS.listAnswers,
    {
      title: "Pick up answers",
      description: `Pick up the answers the owner gave in the inbox, and their replies to updates. With bot, only those to asks filed under that name. Without it, those of every bot on this connection.
- items: the answers and expired asks nobody has picked up yet.
- unfinished: those picked up over an hour ago and never resolved.
Finish both in this run, down to a ${TOOLS.resolveItem} call for each that is yours.
- waiting: how many asks still need a later check.
A scheduled run that finds no items and nothing unfinished ends there, without a message.`,
      inputSchema: listAnswersQuerySchema,
      annotations: {
        title: "Pick up answers",
        readOnlyHint: false,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    (query) =>
      run(
        async () => {
          const page = await api.listAnswers(query);
          const mayMix =
            !query.bot && page.items.length + page.unfinished.length > 0;
          return {
            page,
            hasSeveralNames: mayMix && (await api.hasSeveralNames()),
          };
        },
        ({ page, hasSeveralNames }) => ({
          content: [
            ...asResult(page).content,
            ...texts(
              page.items.length + page.unfinished.length ? [ACT_NOW] : []
            ),
            ...texts(
              [...page.items, ...page.unfinished].some(({ series }) => series)
                ? [REPLIED_TO_UPDATE]
                : []
            ),
            ...texts(hasSeveralNames ? [SEVERAL_NAMES] : []),
          ],
        })
      )
  );

  server.registerTool(
    TOOLS.resolveItem,
    {
      title: "Mark an item done",
      description: `Moves an item to Done. Call once you have acted on an answer given in the inbox. If the owner answered in chat, call ${TOOLS.withdrawItem} instead.`,
      inputSchema: itemIdSchema,
      annotations: {
        title: "Mark an item done",
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    ({ id }) => run(() => api.resolveItem(id))
  );

  server.registerTool(
    TOOLS.withdrawItem,
    {
      title: "Withdraw an ask",
      description:
        "Takes an ask out of the owner's inbox. Call when the owner answered it in chat, or when it no longer matters. If the returned item has an answer, the owner also answered in the inbox: wait for this result before you act, and if the two answers differ, ask which one stands.",
      inputSchema: itemIdSchema,
      annotations: {
        title: "Withdraw an ask",
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    ({ id }) =>
      run(
        async () => {
          const withdrawn = await api.withdrawItem(id);
          return { withdrawn, ready: await readyFacts([withdrawn.bot]) };
        },
        ({ withdrawn, ready }) => ({
          content: [...asResult(withdrawn).content, ...texts(ready)],
        })
      )
  );

  server.registerTool(
    TOOLS.instantAnswers,
    {
      title: "Set up how answers reach you",
      description:
        "Call it once you are connected, before you file a test question, and when the owner asks to set up the webhook or the check for Re:bots. Returns the steps for your platform.",
      inputSchema: z.object({
        webhook: z
          .boolean()
          .describe(
            "true if your platform can start a routine of yours when a URL is called. Look at your routine settings or tools before you answer."
          ),
      }),
      annotations: {
        title: "Set up how answers reach you",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    ({ webhook }) =>
      run(
        () => api.setUpAnswers(webhook),
        (steps) => ({ content: texts([steps]) })
      )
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
  if (!(await runtime.allow("mcp", caller.id))) {
    return Response.json(
      toErrorBody(
        new InboxError("rate_limited", "Too many calls from this source", {
          hint: "Wait a minute. File several asks in one call with items.",
        })
      ),
      { status: 429, headers: { "retry-after": "60" } }
    );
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
        {
          userId: claims.sub,
          sourceId: claims[SOURCE_CLAIM],
          clientId: claims.azp,
        },
        runtime.now()
      )
    )
  );
