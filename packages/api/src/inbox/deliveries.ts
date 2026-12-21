import type { InboxDatabase } from "@openloops/db";
import { delivery, item, source } from "@openloops/db/schema/inbox";
import { and, asc, eq, isNotNull, lte, ne } from "drizzle-orm";

import { decryptSecret, newId } from "./crypto";
import { statusAfterArrival } from "./items";
import { pushToOwner } from "./notify";
import { itemUrl, testEvent } from "./public";
import { classifyResponse, describeStatus, nextAttemptAt } from "./retry";
import type { InboxRuntime } from "./runtime";
import { buildReplyHeaders } from "./signing";

export interface DeliveryDeps {
  db: InboxDatabase;
  masterSecret: string;
  fetch: typeof fetch;
  now: () => Date;
  baseUrl: string;
}

const LEASE_MS = 2 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;
const PAYLOAD_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

type SourceRow = typeof source.$inferSelect;

export interface SendResult {
  ok: boolean;
  status: number | null;
  message: string;
  responseSnippet: string | null;
}

const post = async (
  deps: DeliveryDeps,
  target: SourceRow,
  id: string,
  body: string
): Promise<SendResult> => {
  if (!target.replyUrl) {
    return {
      ok: false,
      status: null,
      message: "This source has no reply webhook",
      responseSnippet: null,
    };
  }
  const secret = target.replySecret
    ? await decryptSecret(target.replySecret, deps.masterSecret)
    : null;
  const headers = await buildReplyHeaders({
    auth: target.replyAuth,
    secret,
    id,
    timestamp: Math.floor(deps.now().getTime() / 1000),
    body,
  });
  try {
    const response = await deps.fetch(target.replyUrl, {
      method: "POST",
      headers,
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const text = await response.text().catch(() => "");
    return {
      ok: response.ok,
      status: response.status,
      message: response.ok
        ? `Accepted (HTTP ${response.status})`
        : describeStatus(response.status),
      responseSnippet: text.slice(0, 300) || null,
    };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return {
      ok: false,
      status: null,
      message: timedOut
        ? "The endpoint did not answer within 10 seconds"
        : "Could not reach the endpoint",
      responseSnippet:
        error instanceof Error ? error.message.slice(0, 300) : null,
    };
  }
};

const failureStatus = (outcome: string, retryAt: Date | null) => {
  if (retryAt) {
    return "pending";
  }
  return outcome === "retry" ? "abandoned" : "failed";
};

type DeliveryRow = typeof delivery.$inferSelect;

const answerItemId = (row: DeliveryRow) =>
  row.itemId && row.eventType === "inbox.item.answered" ? row.itemId : null;

const markArrived = async (deps: DeliveryDeps, row: DeliveryRow, at: Date) => {
  const itemId = answerItemId(row);
  if (!itemId) {
    return;
  }
  const [current] = await deps.db
    .select()
    .from(item)
    .where(eq(item.id, itemId))
    .limit(1);
  if (current?.status !== "answered") {
    return;
  }
  const status = statusAfterArrival(current);
  await deps.db
    .update(item)
    .set({
      status,
      deliveryState: "delivered",
      resolvedAt: status === "resolved" ? at : null,
    })
    .where(and(eq(item.id, itemId), eq(item.status, "answered")));
};

const markUnsent = async (
  deps: DeliveryDeps,
  row: DeliveryRow,
  retryAt: Date | null
) => {
  const itemId = answerItemId(row);
  if (!itemId) {
    return;
  }
  const [updated] = await deps.db
    .update(item)
    .set({ deliveryState: retryAt ? "retrying" : "failed" })
    .where(and(eq(item.id, itemId), eq(item.status, "answered")))
    .returning();
  if (updated && !retryAt) {
    await pushToOwner(deps, updated.userId, {
      title: `Not delivered to ${updated.bot}`,
      body: updated.title,
      click: itemUrl(deps.baseUrl, updated.id),
      priority: 4,
      tags: ["warning"],
    });
  }
};

export const attemptDelivery = async (
  deps: DeliveryDeps,
  deliveryId: string
): Promise<SendResult | null> => {
  const now = deps.now();
  const [claimed] = await deps.db
    .update(delivery)
    .set({ nextAttemptAt: new Date(now.getTime() + LEASE_MS) })
    .where(
      and(
        eq(delivery.id, deliveryId),
        eq(delivery.status, "pending"),
        isNotNull(delivery.nextAttemptAt),
        lte(delivery.nextAttemptAt, now)
      )
    )
    .returning();
  if (!claimed) {
    return null;
  }

  const [target] = await deps.db
    .select()
    .from(source)
    .where(eq(source.id, claimed.sourceId))
    .limit(1);
  if (!target?.replyUrl || target.replyDisabledAt) {
    await deps.db
      .update(delivery)
      .set({
        status: "abandoned",
        nextAttemptAt: null,
        lastError: target?.replyDisabledAt
          ? "Replies to this source are paused"
          : "No reply webhook",
      })
      .where(eq(delivery.id, claimed.id));
    const itemId = answerItemId(claimed);
    if (itemId) {
      await deps.db
        .update(item)
        .set({
          deliveryState: target?.replyUrl ? "not_sent" : "awaiting_pickup",
        })
        .where(and(eq(item.id, itemId), eq(item.status, "answered")));
    }
    return null;
  }

  const result = await post(deps, target, claimed.id, claimed.payload);
  const attempts = claimed.attempts + 1;
  const outcome =
    result.status === null ? "retry" : classifyResponse(result.status);
  const finishedAt = deps.now();

  if (outcome === "delivered") {
    await deps.db
      .update(delivery)
      .set({
        status: "delivered",
        attempts,
        lastStatusCode: result.status,
        lastError: null,
        deliveredAt: finishedAt,
        nextAttemptAt: null,
      })
      .where(eq(delivery.id, claimed.id));
    await markArrived(deps, claimed, finishedAt);
    return result;
  }

  const retryAt =
    outcome === "retry" ? nextAttemptAt(attempts, finishedAt) : null;
  await deps.db
    .update(delivery)
    .set({
      status: failureStatus(outcome, retryAt),
      attempts,
      lastStatusCode: result.status,
      lastError: result.message,
      nextAttemptAt: retryAt,
    })
    .where(eq(delivery.id, claimed.id));

  await markUnsent(deps, claimed, retryAt);

  if (outcome === "gone") {
    await deps.db
      .update(source)
      .set({ replyDisabledAt: finishedAt, replyDisabledReason: result.message })
      .where(eq(source.id, target.id));
  }
  return result;
};

export const runDueDeliveries = async (deps: DeliveryDeps, limit = 50) => {
  const due = await deps.db
    .select({ id: delivery.id })
    .from(delivery)
    .where(
      and(
        eq(delivery.status, "pending"),
        isNotNull(delivery.nextAttemptAt),
        lte(delivery.nextAttemptAt, deps.now())
      )
    )
    .orderBy(asc(delivery.nextAttemptAt))
    .limit(limit);

  const results = await Promise.allSettled(
    due.map((row) => attemptDelivery(deps, row.id))
  );
  return {
    attempted: due.length,
    errors: results.filter((result) => result.status === "rejected").length,
  };
};

export const purgeOldDeliveryPayloads = async (
  db: InboxDatabase,
  now: Date
) => {
  const cutoff = new Date(now.getTime() - PAYLOAD_RETENTION_MS);
  const purged = await db
    .update(delivery)
    .set({ payload: "" })
    .where(
      and(
        eq(delivery.status, "delivered"),
        isNotNull(delivery.deliveredAt),
        lte(delivery.deliveredAt, cutoff),
        ne(delivery.payload, "")
      )
    )
    .returning({ id: delivery.id });
  return purged.length;
};

export const retryDeliveryNow = async (
  deps: DeliveryDeps,
  userId: string,
  deliveryId: string
) => {
  const now = deps.now();
  const [row] = await deps.db
    .update(delivery)
    .set({ status: "pending", nextAttemptAt: now })
    .where(and(eq(delivery.id, deliveryId), eq(delivery.userId, userId)))
    .returning();
  if (!row) {
    return null;
  }
  return attemptDelivery(deps, row.id);
};

export const sendTestEvent = async (
  deps: DeliveryDeps,
  target: SourceRow
): Promise<SendResult> => {
  const now = deps.now();
  const event = testEvent(target.name, now);
  const id = newId("msg");
  const body = JSON.stringify(event);
  const result = await post(deps, target, id, body);
  await deps.db.insert(delivery).values({
    id,
    userId: target.userId,
    sourceId: target.id,
    itemId: null,
    eventType: event.type,
    payload: body,
    status: result.ok ? "delivered" : "failed",
    attempts: 1,
    lastStatusCode: result.status,
    lastError: result.ok ? null : result.message,
    deliveredAt: result.ok ? deps.now() : null,
  });
  return result;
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
