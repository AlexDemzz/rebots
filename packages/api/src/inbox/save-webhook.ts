import { source } from "@rebots/db/schema/inbox";
import { and, isNotNull } from "drizzle-orm";

import { sendTestEvent } from "./deliveries";
import { canSendReplies, requeueUnsent } from "./items";
import type { SourceRow } from "./items";
import type { InboxRuntime } from "./runtime";
import { loadOwnedSource, sameWebhook, updateSourceReply } from "./sources";

/**
 * Tries a source's webhook, and turns it on when the test arrives. An outage leaves one that is on
 * as it is: its bot no longer checks for answers itself. A refusal pauses it.
 */
export const testWebhook = async (runtime: InboxRuntime, saved: SourceRow) => {
  const { db, baseUrl } = runtime;
  const test = await sendTestEvent(runtime, saved);
  const wasOn = canSendReplies(saved);
  if (!saved.replyUrl || (wasOn && !test.ok && test.outcome !== "refused")) {
    return { source: saved, test, requeued: 0 };
  }
  const [tested] = await db
    .update(source)
    .set({
      replyDisabledAt: test.ok ? null : runtime.now(),
      replyDisabledReason: test.ok ? null : test.message,
    })
    .where(
      and(
        sameWebhook(saved),
        // Another test may have turned it on since.
        test.ok || wasOn ? undefined : isNotNull(source.replyDisabledAt)
      )
    )
    .returning();
  const requeued =
    test.ok && tested
      ? await requeueUnsent(db, {
          sourceId: saved.id,
          baseUrl,
          now: runtime.now(),
        })
      : 0;
  return { source: tested ?? saved, test, requeued };
};

/**
 * Saves a source's webhook and tries it. It stays paused until a test arrives, so a wrong key
 * never has a bot stop picking its answers up. Without a URL, turns the webhook off.
 */
export const saveWebhook = async (
  runtime: InboxRuntime,
  input: Pick<
    Parameters<typeof updateSourceReply>[1],
    "userId" | "sourceId" | "replyUrl" | "replyAuth" | "replySecret"
  >
) => {
  const { db, masterSecret, baseUrl } = runtime;
  const current = await loadOwnedSource(db, input);
  const isUnchanged =
    input.replyUrl === current.replyUrl &&
    !input.replySecret &&
    (input.replyAuth ?? current.replyAuth) === current.replyAuth;
  if (canSendReplies(current) && isUnchanged) {
    return testWebhook(runtime, current);
  }

  const saved = await updateSourceReply(db, {
    ...input,
    masterSecret,
    baseUrl,
    paused: input.replyUrl
      ? { at: runtime.now(), reason: "The test didn't finish." }
      : undefined,
  });
  return saved.replyUrl
    ? testWebhook(runtime, saved)
    : { source: saved, test: null, requeued: 0 };
};
