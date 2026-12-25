export const LOOPBACK = /^(?:localhost|127\.\d+\.\d+\.\d+|\[::1\])$/u;

/**
 * Where a redirect address leads, in words. An agent picks its own name, but it can't pick this:
 * the access goes there, so it is what tells it from an impostor. Null for no usable address.
 */
export const redirectTarget = (redirectUri: string): string | null => {
  if (!URL.canParse(redirectUri)) {
    return null;
  }
  const { protocol, hostname, host } = new URL(redirectUri);
  if (protocol !== "https:" && protocol !== "http:") {
    return `the app that opens ${protocol}// links`;
  }
  return LOOPBACK.test(hostname) ? "an app on your computer" : host;
};
