const PAGES = new Set([
  "/",
  "/about",
  "/connect",
  "/contact",
  "/desktop-sign-in",
  "/download",
  "/download/linux",
  "/download/macos",
  "/download/windows",
  "/help",
  "/inbox",
  "/legal",
  "/login",
  "/oauth/consent",
  "/privacy",
  "/settings",
  "/sources",
  "/terms",
]);

/** The page of a path, without what it holds: an id, or whatever was typed after the site's name. */
export const pageOf = (path: string) => {
  const page = path.replace(/(?<=.)\/+$/u, "");
  if (PAGES.has(page)) {
    return page;
  }
  return page.startsWith("/sources/") ? "/sources/:id" : "/:unknown";
};

/** One of our addresses keeps its page, another site's only its name. What follows a `?` or a `#` never leaves. */
export const addressOf = (address: string) => {
  if (!URL.canParse(address)) {
    return;
  }
  const { origin, pathname, protocol } = new URL(address);
  if (!/^https?:$/u.test(protocol)) {
    return;
  }
  return origin === window.location.origin
    ? `${origin}${pageOf(pathname)}`
    : origin;
};
