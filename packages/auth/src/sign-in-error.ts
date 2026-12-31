/** What `ALLOWED_EMAILS` refuses: the `error` that comes back to the sign-in page after Google or Apple, and the code for an email. */
export const SIGN_IN_RESTRICTED = "sign_in_restricted";

/** Better Auth's code for an action that needs a sign-in less than a day old. */
export const SESSION_NOT_FRESH = "SESSION_NOT_FRESH";

/** The code of the refusal when an address was sent too many codes, by anyone. */
export const TOO_MANY_CODES = "TOO_MANY_CODES";

/** The code of the answer when the email with a code could not leave. */
export const CODE_NOT_SENT = "CODE_NOT_SENT";

/** The code of the refusal to email a code to the one account that signs in with a password. */
export const USE_PASSWORD = "USE_PASSWORD";
