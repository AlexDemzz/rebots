/** zod's own rule, which the server applies. zod itself would be a tenth of the app's code. */
const EMAIL =
  /^(?:[\w'+-]+\.)*[\w'+-]*[\w+-]@(?:[a-z\d][a-z\d-]*\.)+[a-z]{2,}$/iu;

export const isEmail = (text: string) => EMAIL.test(text.trim());

/** The server's code for an address that was sent too many codes, by anyone. */
export const TOO_MANY_CODES = "TOO_MANY_CODES";
