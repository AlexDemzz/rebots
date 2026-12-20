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
