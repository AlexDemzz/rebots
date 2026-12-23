/** How the desktop app names itself when it asks the browser to sign it in. */
export const DESKTOP_CLIENT_ID = "rebots-desktop";
/** The page of the browser that lets it in. */
export const DESKTOP_SIGN_IN_PATH = "/desktop-sign-in";
/** Carries the code that the browser showed, typed in the app, on POST /api/auth/device/token. */
export const DESKTOP_CONFIRMATION_HEADER = "x-rebots-confirmation";
export const DESKTOP_CONFIRMATION_LENGTH = 8;
/** The `error` for a code that isn't the one the browser showed. */
export const WRONG_CONFIRMATION = "wrong_confirmation";
