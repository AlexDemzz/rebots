import type { InboxDatabase } from "@rebots/db";
import { APIError } from "better-auth/api";
import { constantTimeEqual, makeSignature } from "better-auth/crypto";

import { DESKTOP_CONFIRMATION_LENGTH, WRONG_CONFIRMATION } from "./desktop";

const LETTER_A = 65;

/**
 * The code the browser shows once the person let the app in. Anyone can ask for a sign-in and
 * send its link around, so the app only gets the session with this code, which nobody but the
 * person who allowed it has seen.
 */
export const confirmationCode = async (secret: string, userCode: string) => {
  // Better Auth finds a request by a code in lowercase or with a dash too.
  const request = userCode.replaceAll(/[^a-z]/giu, "").toUpperCase();
  const signature = await makeSignature(
    `desktop-confirmation:${request}`,
    secret
  );
  return Array.from(
    atob(signature).slice(0, DESKTOP_CONFIRMATION_LENGTH),
    (byte) => String.fromCodePoint(LETTER_A + ((byte.codePointAt(0) ?? 0) % 26))
  ).join("");
};

/**
 * Answers the app itself until it sends the right code. Better Auth must not see the request
 * before: it would hand over the session if the person allowed it in the meantime.
 */
export const assertConfirmed = async (
  database: InboxDatabase,
  secret: string,
  input: { deviceCode: unknown; confirmation: string | null | undefined }
) => {
  if (typeof input.deviceCode !== "string") {
    return;
  }
  const request = await database.query.deviceCode.findFirst({
    where: { deviceCode: input.deviceCode },
    columns: { userCode: true, status: true, expiresAt: true },
  });
  // Better Auth refuses these on its own.
  if (
    !request ||
    request.status === "denied" ||
    request.expiresAt.getTime() < Date.now()
  ) {
    return;
  }
  if (!input.confirmation) {
    throw new APIError("BAD_REQUEST", {
      error: "authorization_pending",
      error_description: "The browser hasn't let the app in yet",
    });
  }
  const expected = await confirmationCode(secret, request.userCode);
  if (!constantTimeEqual(input.confirmation, expected)) {
    throw new APIError("BAD_REQUEST", {
      error: WRONG_CONFIRMATION,
      error_description: "This isn't the code the browser shows",
    });
  }
};
