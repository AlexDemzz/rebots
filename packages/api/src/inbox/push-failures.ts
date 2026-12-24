// What production logs say about pushes that fail. The errors and answers themselves stay out
// of the log: they can hold a title, a text or a push token.

/** Expo's codes look like `MessageTooBig`. Anything else in that field is not repeated. */
const EXPO_CODE = /^(?=.{1,40}$)(?:[A-Z][a-z]+){2,}$/u;

export const expoCode = (code: string | undefined) => {
  if (!code) {
    return "no code";
  }
  return EXPO_CODE.test(code) ? code : "unrecognized code";
};

export class ExpoHttpError extends Error {
  override name = "ExpoHttpError";
  readonly status: number;

  constructor(status: number) {
    super("Expo refused the request");
    this.status = status;
  }
}

export const errorKind = (error: unknown) => {
  if (error instanceof ExpoHttpError) {
    return `HTTP ${error.status}`;
  }
  return error instanceof Error ? error.name : "unknown error";
};

export const describeFailure = (what: string, kind: string, phones: number) =>
  `${what}: ${kind} (phones: ${phones})`;

/** Takes the kind of failure of each phone, and logs one line per kind. */
export const logPushFailures = (what: string, kinds: string[]) => {
  for (const kind of new Set(kinds)) {
    const phones = kinds.filter((other) => other === kind).length;
    console.error(describeFailure(what, kind, phones));
  }
};
