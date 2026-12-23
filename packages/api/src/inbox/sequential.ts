/** Runs `fn` on every item, `size` at a time. One that fails doesn't stop the others. */
export const runInGroups = async <T>(
  items: readonly T[],
  size: number,
  fn: (item: T) => Promise<unknown>
) => {
  const groups = Array.from(
    { length: Math.ceil(items.length / size) },
    (_, index) => items.slice(index * size, (index + 1) * size)
  );
  await mapSequentially(groups, (group) => Promise.allSettled(group.map(fn)));
};

/**
 * Maps `items` through an async function one at a time, in order. Each call
 * starts only after the previous one settled, and the first rejection stops
 * the remaining calls.
 */
export const mapSequentially = <T, R>(
  items: readonly T[],
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> => {
  const results: R[] = [];
  const remaining = items.entries();

  const runNext = async (): Promise<R[]> => {
    const next = remaining.next();
    if (next.done) {
      return results;
    }
    const [index, item] = next.value;
    results.push(await fn(item, index));
    return runNext();
  };

  return runNext();
};
