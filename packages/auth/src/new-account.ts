/** The user and its first session are made in one request. The desktop app's own session comes later: its code is typed by hand. */
const SAME_REQUEST_MS = 2000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** When the account was made, if it is less than a day old and this is the session it was made with. Null otherwise. */
export const signedUpAt = ({
  user,
  session,
}: Record<"user" | "session", { createdAt: Date }>) => {
  const madeAt = user.createdAt.getTime();
  return session.createdAt.getTime() - madeAt < SAME_REQUEST_MS &&
    Date.now() - madeAt < DAY_MS
    ? madeAt
    : null;
};
