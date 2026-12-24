import { SIGN_IN_RESTRICTED } from "@rebots/auth/sign-in-error";

// What the providers send back when the person closes their page.
const CANCELLED = new Set(["access_denied", "user_cancelled_authorize"]);

/** Better Auth sends a refused Google or Apple sign-in back to this page with an `error` in its address. */
export const socialErrorMessage = (search: string): string | null => {
  const error = new URLSearchParams(search).get("error");
  if (!error || CANCELLED.has(error)) {
    return null;
  }
  return error === SIGN_IN_RESTRICTED
    ? "Sign-in is restricted on this instance."
    : "That sign-in didn't go through. Try again, or sign in another way.";
};

/** This page, without the last error. An agent's OAuth request lives in its address, so a second try still answers it. */
export const socialErrorUrl = (href: string): string => {
  const url = new URL(href);
  url.searchParams.delete("error");
  url.searchParams.delete("error_description");
  return url.toString();
};

/** The same for an account that Settings could not connect. */
export const connectErrorMessage = (search: string): string | null => {
  const error = new URLSearchParams(search).get("error");
  if (error === "account_already_linked_to_different_user") {
    return "That account already opens another Re:bots account. Sign in with it to disconnect it or delete that account, then connect it here.";
  }
  return socialErrorMessage(search)
    ? "That account wasn't connected. Try again."
    : null;
};
