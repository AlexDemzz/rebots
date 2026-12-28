interface FollowedSource {
  id: string;
  allowedAt: Date | null;
  lastFiledAt: Date | null;
  setUpAt: Date | null;
  takesWebhook: boolean | null;
}

/**
 * Where a bot that is being connected stands, from the sources before and now. Neither allowing it
 * nor its first call is proof that it works: platforms call a server just to test it. It is connected
 * when its source got a question since. A bot allowed before is noticed by its first question ever, or
 * when it sets up how its answers get back. In a
 * source with other bots, a question from one of them passes for it.
 */
export const connectionSince = <Source extends FollowedSource>(
  before: readonly FollowedSource[],
  now: readonly Source[]
) => {
  const earlier = new Map(before.map((source) => [source.id, source]));
  const isNew = (
    source: FollowedSource,
    moment: "allowedAt" | "lastFiledAt" | "setUpAt"
  ) => {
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
    return { state: "waiting" as const, source: undefined, takesWebhook: null };
  }
  const { allowedAt, lastFiledAt } = source;
  const isConnected =
    lastFiledAt &&
    isNew(source, "lastFiledAt") &&
    (!allowedAt || lastFiledAt > allowedAt);
  return {
    /** Whether a webhook can wake it, once it said so. */
    takesWebhook: isNew(source, "setUpAt") ? source.takesWebhook : null,
    state: isConnected ? ("connected" as const) : ("allowed" as const),
    source,
  };
};
