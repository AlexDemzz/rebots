import type { SourceListItem } from "./types";
import { webhookWorks } from "./webhook";

type FollowedSource = Pick<
  SourceListItem,
  | "id"
  | "allowedAt"
  | "lastFiledAt"
  | "setUpAt"
  | "takesWebhook"
  | "replyUrl"
  | "replyDisabledAt"
>;

type Moment = "allowedAt" | "lastFiledAt" | "setUpAt";

/**
 * What the owner of a bot that is being connected has to do next, from the sources before and now.
 * Neither allowing it nor its first call is proof that it works: platforms call a server just to
 * test it. It is connected when its source got a question since. A bot allowed before is noticed by
 * its first question ever, or when it sets up how its answers get back. In a source with other bots,
 * a question from one of them passes for it.
 */
export const connectionSince = <Source extends FollowedSource>(
  before: readonly FollowedSource[],
  now: readonly Source[]
) => {
  const earlier = new Map(before.map((source) => [source.id, source]));
  const isNew = (source: FollowedSource, moment: Moment) => {
    const at = source[moment];
    return (
      at !== null &&
      at.getTime() !== earlier.get(source.id)?.[moment]?.getTime()
    );
  };
  const source = now.find(
    (each) =>
      isNew(each, "allowedAt") ||
      isNew(each, "setUpAt") ||
      (each.lastFiledAt && !earlier.get(each.id)?.lastFiledAt)
  );
  if (!source) {
    return { step: "message" as const };
  }
  /** What it said of its platform, or null when it said nothing. */
  const takesWebhook = isNew(source, "setUpAt") ? source.takesWebhook : null;
  if (takesWebhook && !webhookWorks(source)) {
    return { step: "webhook" as const, source };
  }
  const { allowedAt, lastFiledAt } = source;
  const hasAsked =
    lastFiledAt &&
    isNew(source, "lastFiledAt") &&
    (!allowedAt || lastFiledAt > allowedAt);
  if (hasAsked) {
    return { step: "connected" as const, source, takesWebhook };
  }
  // Its answers are settled: nothing sends the owner back to the messages.
  return {
    step: isNew(source, "setUpAt")
      ? ("question" as const)
      : ("finish" as const),
  };
};

export type Connection<Source extends FollowedSource> = ReturnType<
  typeof connectionSince<Source>
>;

/** Said aloud when the step changes: the owner is often in another app by then. */
export const connectionNews = (connection: Connection<SourceListItem>) => {
  switch (connection.step) {
    case "finish": {
      return "Almost there. Now send your bot the last message.";
    }
    case "question": {
      return "Waiting for its test question…";
    }
    case "webhook": {
      return "Your bot is ready for its webhook";
    }
    case "connected": {
      return `${connection.source.name} is connected`;
    }
    default: {
      return null;
    }
  }
};
