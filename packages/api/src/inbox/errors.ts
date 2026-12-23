export type InboxErrorCode =
  | "unauthorized"
  | "not_found"
  | "invalid_request"
  | "bundled_asks"
  | "conflict"
  | "not_answerable"
  | "content_changed"
  | "quota_exceeded"
  | "rate_limited";

const STATUS_BY_CODE: Record<InboxErrorCode, number> = {
  unauthorized: 401,
  not_found: 404,
  invalid_request: 400,
  bundled_asks: 422,
  conflict: 409,
  not_answerable: 409,
  content_changed: 409,
  quota_exceeded: 409,
  rate_limited: 429,
};

export class InboxError extends Error {
  readonly code: InboxErrorCode;
  readonly status: number;
  readonly hint: string | undefined;
  readonly details: unknown;

  constructor(
    code: InboxErrorCode,
    message: string,
    options: { hint?: string; details?: unknown } = {}
  ) {
    super(message);
    this.name = "InboxError";
    this.code = code;
    this.status = STATUS_BY_CODE[code];
    this.hint = options.hint;
    this.details = options.details;
  }
}

export const toErrorBody = (error: InboxError) => ({
  error: {
    code: error.code,
    message: error.message,
    ...(error.hint ? { hint: error.hint } : {}),
    ...(error.details === undefined ? {} : { details: error.details }),
  },
});
