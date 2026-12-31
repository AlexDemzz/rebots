import type { CaptureResult } from "posthog-js";

/** The names an error keeps. Any other could be made of what someone wrote. */
const KNOWN_TYPES = new Set([
  "AggregateError",
  "DOMException",
  "Error",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TRPCClientError",
  "TypeError",
  "URIError",
]);

/** The network, or a new version of the site: nothing in the code to fix. Each browser has its own words. */
const NETWORK =
  /failed to fetch|load failed|networkerror|network connection was lost|dynamically imported module|importing a module script failed|unable to preload css/iu;

const SITE_FILE = /^\/assets\/[\w.-]+\.js$/u;
const FUNCTION_NAME = /^[\w$.<> ]{1,80}$/u;
const CALL_NAME = /^[\w.]{1,60}$/u;

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null;

const fieldsIn = (list: unknown) =>
  Array.isArray(list) ? list.filter(isFields) : [];

const siteFile = (file: unknown) => {
  if (typeof file !== "string" || !URL.canParse(file)) {
    return;
  }
  const { origin, pathname } = new URL(file);
  return origin === window.location.origin && SITE_FILE.test(pathname)
    ? `${origin}${pathname}`
    : undefined;
};

/** Where it happened, in the site's own files. A message can imitate a line of the stack, so a name it holds is left out. */
const placesOf = (stack: unknown, messages: string[]) =>
  fieldsIn(isFields(stack) ? stack.frames : null).flatMap((frame) => {
    const filename = siteFile(frame.filename);
    if (!filename) {
      return [];
    }
    const name = String(frame.function);
    const isName =
      FUNCTION_NAME.test(name) &&
      !messages.some((message) => message.includes(name));
    return [
      {
        platform: "web:javascript",
        filename,
        function: isName ? name : "?",
        in_app: true,
        lineno: Number(frame.lineno) || 0,
        colno: Number(frame.colno) || 0,
      },
    ];
  });

/**
 * What is left of an error: its kind and where it happened. Its message can hold anything, so it stays
 * in the browser. Null for the network's failures and for what didn't happen in the site's own code.
 */
export const errorReportOf = ({ event, properties }: CaptureResult) => {
  if (event !== "$exception") {
    return null;
  }
  const errors = fieldsIn(properties.$exception_list);
  const messages = errors.map(({ value }) => String(value));
  const list = errors.map((error, index) => {
    const type = KNOWN_TYPES.has(String(error.type))
      ? String(error.type)
      : "Error";
    const mechanism = isFields(error.mechanism) ? error.mechanism : {};
    return {
      type,
      value: type,
      mechanism: {
        type: "generic",
        handled: mechanism.handled === true,
        exception_id: index,
        ...(typeof mechanism.parent_id === "number" && {
          parent_id: mechanism.parent_id,
        }),
      },
      stacktrace: { type: "raw", frames: placesOf(error.stacktrace, messages) },
    };
  });
  const { call } = properties;
  if (
    (!call && messages.some((message) => NETWORK.test(message))) ||
    list.every(({ stacktrace }) => stacktrace.frames.length === 0)
  ) {
    return null;
  }
  return {
    $exception_level: "error",
    $exception_list: list,
    /** The call that failed on the server. */
    ...(typeof call === "string" && CALL_NAME.test(call) && { call }),
  };
};
