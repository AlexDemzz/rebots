import { authClient } from "./auth-client";
import { defer } from "./defer";

const DAY = 24 * 60 * 60 * 1000;
/** Better Auth's defaults: a session lasts 7 days, and is renewed once it is a day old. */
const RENEWED_BELOW = 6 * DAY;
/** With a phone's clock ahead of the server's, the renewal is not due yet: don't insist. */
const ASK_AGAIN_AFTER = 5 * 60 * 1000;

interface SessionState {
  data: { session: { expiresAt: Date | string } } | null;
  isRefetching: boolean;
  refetch: () => Promise<void>;
}

const readState = (): SessionState | undefined =>
  authClient.$store.atoms.session?.get();

const whenFetched = async () => {
  const { promise, resolve } = defer<undefined>();
  const stop = authClient.$store.atoms.session?.listen(
    (state: SessionState) => {
      if (!state.isRefetching) {
        resolve(undefined);
      }
    }
  );
  await promise;
  stop?.();
};

let renewal: Promise<void> | undefined;
let askedAt = 0;

/**
 * Lets Better Auth renew the session before any other call can. The first request of a day-old
 * session renews it on the server, and only the answer of Better Auth's own route carries the
 * cookie's new expiry: renewed by tRPC, the phone would be signed out after a week in use.
 *
 * Better Auth already asks for the session at launch and on each return to the app, so this waits
 * for that request, and sends one only for a session that grows old while the app stays open. The
 * rest of the time it returns at once.
 */
export const renewSession = async () => {
  if (renewal) {
    await renewal;
    return;
  }
  const state = readState();
  const expiresAt = state?.data?.session.expiresAt;
  const now = Date.now();
  if (
    !state ||
    !expiresAt ||
    new Date(expiresAt).getTime() - now > RENEWED_BELOW ||
    now - askedAt < ASK_AGAIN_AFTER
  ) {
    return;
  }
  askedAt = now;
  // Better Auth keeps a failure in its state, and the call that follows says it too.
  renewal = state.isRefetching ? whenFetched() : state.refetch();
  await renewal;
  renewal = undefined;
};
