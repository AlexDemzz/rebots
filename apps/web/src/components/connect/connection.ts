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
 * when its source got a question since, or its first one ever if the bot was allowed before. In a
 * source with other bots, a question from one of them passes for it.
 */
export const connectionSince = <Source extends FollowedSource>(
  before: readonly FollowedSource[],
  now: readonly Source[]
) => {
  const earlier = new Map(before.map((source) => [source.id, source]));
  const source = now.find(({ id, allowedAt, lastFiledAt }) => {
    const known = earlier.get(id);
    return (
      (allowedAt && allowedAt.getTime() !== known?.allowedAt?.getTime()) ||
      (lastFiledAt && !known?.lastFiledAt)
    );
  });
  if (!source) {
    return { state: "waiting" as const, source: undefined, webhook: null };
  }
  const { allowedAt, lastFiledAt } = source;
  const isConnected = lastFiledAt && (!allowedAt || lastFiledAt > allowedAt);
  const hasSaid =
    source.setUpAt &&
    source.setUpAt.getTime() !== earlier.get(source.id)?.setUpAt?.getTime();
  return {
    /** Whether a webhook can wake it, once it said so. */
    webhook: hasSaid ? source.takesWebhook : null,
    state: isConnected ? ("connected" as const) : ("allowed" as const),
    source,
  };
};
