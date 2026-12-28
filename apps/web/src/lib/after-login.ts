const INBOX_URL = "/inbox?view=needs";
const HERE = "https://here.invalid";

export const loginHref = (from: string) =>
  from.startsWith("/sources")
    ? `/login?next=${encodeURIComponent(from)}`
    : "/login";

/** Whether this leads to a page of the app once a browser has read it, never to another site. */
const isAppPage = (next: string) => {
  if (!URL.canParse(next, HERE)) {
    return false;
  }
  const { origin, pathname } = new URL(next, HERE);
  return origin === HERE && /^\/(?:inbox|sources)(?:\/|$)/u.test(pathname);
};

/** Where to go once signed in: the page the link led to, or the inbox. */
export const afterLogin = ({ next }: { next?: unknown }) =>
  typeof next === "string" && isAppPage(next) ? next : INBOX_URL;
