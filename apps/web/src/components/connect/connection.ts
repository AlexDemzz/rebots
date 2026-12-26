interface FollowedSource {
  id: string;
  allowedAt: Date | null;
  lastFiledAt: Date | null;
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
    return { state: "waiting" as const, source: undefined };
  }
  const { allowedAt, lastFiledAt } = source;
  const isConnected = lastFiledAt && (!allowedAt || lastFiledAt > allowedAt);
  return {
    state: isConnected ? ("connected" as const) : ("allowed" as const),
    source,
  };
};
