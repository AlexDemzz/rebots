const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" &&
  value !== null &&
  Object.getPrototypeOf(value) === Object.prototype;

/**
 * Keeps every part of an answer that a new fetch did not change as the same object, so what shows it
 * doesn't render. TanStack Query does this by itself, except that it takes each Date for a new one,
 * and every item holds some.
 */
export const shareData = (old: unknown, next: unknown): unknown => {
  if (old instanceof Date && next instanceof Date) {
    return old.getTime() === next.getTime() ? old : next;
  }
  if (Array.isArray(old) && Array.isArray(next)) {
    const shared = next.map((value, index) => shareData(old[index], value));
    return old.length === shared.length &&
      shared.every((value, index) => value === old[index])
      ? old
      : shared;
  }
  if (isRecord(old) && isRecord(next)) {
    const entries = Object.entries(next).map(
      ([key, value]) => [key, shareData(old[key], value)] as const
    );
    return Object.keys(old).length === entries.length &&
      entries.every(([key, value]) => key in old && value === old[key])
      ? old
      : Object.fromEntries(entries);
  }
  return next;
};
