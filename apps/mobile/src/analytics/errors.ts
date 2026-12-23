import ExceptionsManager from "react-native/Libraries/Core/ExceptionsManager";

import { defer } from "@/lib/defer";

import type { CaptureEvent } from "./client";

/** The longest a failing app stays on the screen for its report to leave. */
const LONGEST_MS = 2000;

/** The names an error keeps. Any other could be made of what someone wrote. */
const KNOWN_TYPES = new Set([
  "AbortError",
  "AggregateError",
  "Error",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TRPCClientError",
  "TypeError",
  "URIError",
]);

const LEVELS = ["fatal", "error"];
const FUNCTION_NAME = /^[\w$.<>]{1,80}$/u;
const CHUNK_ID = /^[\da-f-]{36}$/iu;

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null;

const fieldsIn = (list: unknown) =>
  Array.isArray(list) ? list.filter(isFields) : [];

const matching = (value: unknown, pattern: RegExp) =>
  typeof value === "string" && pattern.test(value) ? value : undefined;

/** Where it happened: a place in the bundle. A message can imitate a line of the stack, so a name it holds is left out. */
const placeOf = (frame: Fields, messages: string[]) => {
  const name = matching(frame.function, FUNCTION_NAME);
  const chunk = matching(frame.chunk_id, CHUNK_ID);
  return {
    platform: "hermes",
    filename: "app.bundle",
    function:
      name && !messages.some((message) => message.includes(name)) ? name : "?",
    in_app: frame.in_app === true,
    lineno: Number(frame.lineno) || 0,
    colno: Number(frame.colno) || 0,
    ...(chunk && { chunk_id: chunk }),
  };
};

/** What is left of an error: its kind and where it happened. Its message can hold anything, so it stays on the phone. */
export const errorReportOf = ({ event, properties }: CaptureEvent) => {
  if (event !== "$exception") {
    return null;
  }
  const errors = fieldsIn(properties?.$exception_list);
  const app = properties?.$app_namespace;
  const messages = errors.map(({ value }) => String(value));
  return {
    // PostHog finds the code of a version by the app's own id, with its version and build.
    ...(typeof app === "string" && { $app_namespace: app }),
    $exception_level:
      LEVELS.find((level) => level === properties?.$exception_level) ?? "error",
    $exception_list: errors.map((error, index) => {
      const type = KNOWN_TYPES.has(String(error.type))
        ? String(error.type)
        : "Error";
      const mechanism = isFields(error.mechanism) ? error.mechanism : {};
      const stack = isFields(error.stacktrace) ? error.stacktrace : {};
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
        stacktrace: {
          type: "raw",
          frames: fieldsIn(stack.frames).map((frame) =>
            placeOf(frame, messages)
          ),
        },
      };
    }),
  };
};

/**
 * Keeps an app that fails open until `sendReports` is done. PostHog only starts sending the report
 * of a fatal error, and nothing of it is saved: the app was gone before it had left.
 */
export const holdFatalErrors = (sendReports: () => Promise<void>) => {
  const { handleException } = ExceptionsManager;
  const forward = (error: unknown, isFatal: boolean) =>
    handleException.call(ExceptionsManager, error, isFatal);

  const close = async (thrown: unknown) => {
    const { promise: timeout, resolve } = defer<null>();
    setTimeout(() => resolve(null), LONGEST_MS);
    await Promise.race([sendReports().catch(() => null), timeout]);
    // Out of the promise, which would swallow what the handler throws.
    setTimeout(() => forward(thrown, true), 0);
  };
  ExceptionsManager.handleException = (error, isFatal) => {
    if (isFatal) {
      void close(error);
    } else {
      forward(error, false);
    }
  };
};
