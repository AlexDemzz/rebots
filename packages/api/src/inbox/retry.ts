const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

// Standard Webhooks' recommended schedule, stretched to about three days so a host
// that is offline over a weekend still gets its answers.
export const RETRY_DELAYS_MS = [
  MINUTE,
  5 * MINUTE,
  30 * MINUTE,
  2 * HOUR,
  5 * HOUR,
  10 * HOUR,
  10 * HOUR,
  24 * HOUR,
  24 * HOUR,
] as const;

export const UNDO_WINDOW_MS = 8 * SECOND;

export const nextAttemptAt = (
  attemptsSoFar: number,
  now: Date,
  random = Math.random
): Date | null => {
  const delay = RETRY_DELAYS_MS[attemptsSoFar - 1];
  if (delay === undefined) {
    return null;
  }
  const jitter = delay * 0.1 * (random() * 2 - 1);
  return new Date(now.getTime() + delay + jitter);
};

export type ResponseOutcome = "delivered" | "retry" | "failed" | "gone";

export const classifyResponse = (status: number): ResponseOutcome => {
  if (status >= 200 && status < 300) {
    return "delivered";
  }
  if (status === 410) {
    return "gone";
  }
  if (status === 408 || status === 425 || status === 429 || status >= 500) {
    return "retry";
  }
  return "failed";
};

export const describeStatus = (status: number): string => {
  switch (status) {
    case 400: {
      return "The endpoint rejected the body. Check that it accepts JSON.";
    }
    case 401:
    case 403: {
      return "The endpoint refused the credentials. Check the auth format and the secret.";
    }
    case 404: {
      return "Nothing at that URL. The webhook may have been deleted or its URL changed.";
    }
    case 410: {
      return "The endpoint says it is gone. Replies to this source are paused.";
    }
    case 413: {
      return "The body is too large for the endpoint.";
    }
    case 415: {
      return "The endpoint wants another content type.";
    }
    case 429: {
      return "Rate limited. The inbox will retry later.";
    }
    case 503: {
      return "The host is offline or busy. The inbox will retry later.";
    }
    case 504: {
      return "The host did not answer in time. The inbox will retry later.";
    }
    default: {
      return status >= 500
        ? "The endpoint had an error. The inbox will retry later."
        : `HTTP ${status}`;
    }
  }
};
