/** The same text as in apps/web/src/components/sources/instructions.ts: change one with the other. */
export const AUTH_HELP = {
  "standard-webhooks": {
    label: "Signed (Standard Webhooks)",
    help: "Signs each request with webhook-id, webhook-timestamp and webhook-signature headers. Paste the signing secret (it usually starts with whsec_).",
    secretLabel: "Signing secret",
  },
  bearer: {
    label: "Bearer token",
    help: "Sends Authorization: Bearer <token>. Paste the token the webhook expects.",
    secretLabel: "Token",
  },
  none: {
    label: "Secret in the URL",
    help: "The URL carries the secret, so no auth header is sent. Keep the URL private.",
    secretLabel: "",
  },
} as const;
