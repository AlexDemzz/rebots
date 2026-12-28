import type { ItemAction, ItemBlock } from "@rebots/db/inbox-types";
import { z } from "zod";

import { blocksSchema } from "./blocks";

export const LIMITS = {
  title: 140,
  body: 2000,
  bot: 80,
  dedupeKey: 200,
  actions: 6,
  actionLabel: 40,
  batch: 25,
  context: 8000,
  url: 2048,
} as const;

const actionSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[\w.:-]+$/u, "Use letters, digits, '_', '.', ':' or '-'"),
  label: z.string().trim().min(1).max(LIMITS.actionLabel),
  style: z.enum(["primary", "danger", "default"]).optional(),
});

const RESERVED_ACTION_IDS = new Set(["dismissed", "handled_elsewhere", "text"]);

export const itemInputSchema = z
  .object({
    bot: z.string().trim().min(1).max(LIMITS.bot),
    dedupe_key: z.string().trim().min(1).max(LIMITS.dedupeKey),
    title: z.string().trim().min(1).max(LIMITS.title),
    body: z.string().trim().max(LIMITS.body).optional(),
    blocks: blocksSchema.default([]),
    actions: z
      .array(actionSchema)
      .max(LIMITS.actions)
      .default([])
      .describe(
        "The owner's answers, as buttons. For something only they can do, one action: Done."
      ),
    allow_text: z.boolean().default(true),
    default_action: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe(
        "Id of the action applied if expires_at passes unanswered. Pick only one that leaves things as they are. Needs expires_at."
      ),
    expires_at: z.iso
      .datetime({ offset: true })
      .optional()
      .describe(
        "Leave out unless an outside event makes the ask useless after this time. Past it, default_action is applied, or the ask expires. Expired is not a yes."
      ),
    open_url: z
      .url({ protocol: /^https?$/u })
      .max(LIMITS.url)
      .optional(),
    context: z.unknown().optional(),
  })
  .superRefine((input, ctx) => {
    const ids = input.actions.map((action) => action.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["actions"],
        message: "Action ids must be unique",
      });
    }
    for (const [index, id] of ids.entries()) {
      if (RESERVED_ACTION_IDS.has(id)) {
        ctx.addIssue({
          code: "custom",
          path: ["actions", index, "id"],
          message: `"${id}" is reserved by the inbox`,
        });
      }
    }
    if (input.default_action && !ids.includes(input.default_action)) {
      ctx.addIssue({
        code: "custom",
        path: ["default_action"],
        message: "default_action must be the id of one of the actions",
      });
    }
    if (input.blocks.length > 0 && !input.body) {
      ctx.addIssue({
        code: "custom",
        path: ["body"],
        message:
          "Items with blocks need a body: a sentence or two saying what the blocks show",
      });
    }
    if (input.actions.length === 0 && !input.allow_text) {
      ctx.addIssue({
        code: "custom",
        path: ["actions"],
        message:
          "Give the owner a way to answer: at least one action, or allow_text: true",
      });
    }
    if (input.expires_at && Date.parse(input.expires_at) <= Date.now()) {
      ctx.addIssue({
        code: "custom",
        path: ["expires_at"],
        message: "expires_at is in the past",
      });
    }
    if (
      input.context !== undefined &&
      JSON.stringify(input.context).length > LIMITS.context
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["context"],
        message: `context must stay under ${LIMITS.context} characters of JSON`,
      });
    }
  });

export type ItemInput = z.infer<typeof itemInputSchema>;

export const updateInputSchema = z.object({
  bot: z.string().trim().min(1).max(LIMITS.bot),
  series: z
    .string()
    .trim()
    .min(1)
    .max(LIMITS.dedupeKey)
    .describe(
      "Names the update, such as daily-recap. Without a date: it stays the same each time."
    ),
  title: z
    .string()
    .trim()
    .min(1)
    .max(LIMITS.title)
    .describe("The news itself, such as: Signups up 12% this week"),
  body: z.string().trim().min(1).max(LIMITS.body),
  blocks: blocksSchema.default([]),
  open_url: z
    .url({ protocol: /^https?$/u })
    .max(LIMITS.url)
    .optional(),
});

export type UpdateInput = z.infer<typeof updateInputSchema>;

const LIST_MARKER = /^\s*(?:\d+[.)]|[-*+•])\s+/u;

export interface BundleProblem {
  path: string;
  message: string;
}

const QUOTED = /"[^"]*"|“[^”]*”|'[^']*'|‘[^’]*’/gu;

const withoutQuotes = (value: string) => value.replaceAll(QUOTED, "");

/** Whether it ends with a question mark, even inside bold. A quoted question is someone else's. */
const ENDS_AS_QUESTION = /\?[*_]*\s*$/u;

const countListedQuestions = (text: string) =>
  text
    .split("\n")
    .filter((line) => LIST_MARKER.test(line) && ENDS_AS_QUESTION.test(line))
    .length;

export const findBundledAsks = (
  input: Pick<ItemInput, "title" | "body"> & Partial<Pick<ItemInput, "blocks">>
): BundleProblem | null => {
  const titleQuestions = (withoutQuotes(input.title).match(/\?/gu) ?? [])
    .length;
  if (titleQuestions > 1) {
    return {
      path: "title",
      message: `The title asks ${titleQuestions} questions. File one item per question.`,
    };
  }

  const inBody = countListedQuestions(input.body ?? "");
  let inBlocks = 0;
  for (const block of input.blocks ?? []) {
    if (block.type === "markdown") {
      inBlocks += countListedQuestions(block.text);
    }
  }
  const listedQuestions = inBody + inBlocks;
  if (listedQuestions > 1) {
    return {
      path: inBody > 1 ? "body" : "blocks",
      message: `The item lists ${listedQuestions} questions. File one item per question, all in one request.`,
    };
  }

  return null;
};

export interface NormalizedItem {
  bot: string;
  dedupeKey: string;
  title: string;
  body: string | null;
  blocks: ItemBlock[] | null;
  actions: ItemAction[];
  allowText: boolean;
  defaultAction: string | null;
  expiresAt: Date | null;
  openUrl: string | null;
  context: unknown;
}

export const normalizeItem = (input: ItemInput): NormalizedItem => ({
  bot: input.bot,
  dedupeKey: input.dedupe_key,
  title: input.title,
  body: input.body || null,
  blocks: input.blocks.length > 0 ? input.blocks : null,
  actions: input.actions,
  allowText: input.allow_text,
  defaultAction: input.default_action ?? null,
  expiresAt: input.expires_at ? new Date(input.expires_at) : null,
  openUrl: input.open_url ?? null,
  context: input.context ?? null,
});
