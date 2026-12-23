import { noop } from "@tanstack/react-query";

/** Promise.withResolvers, which Hermes doesn't have. */
export const defer = <Value>() => {
  const settle: {
    resolve: (value: Value) => void;
    reject: (reason: Error) => void;
  } = { resolve: noop, reject: noop };
  const promise = new Promise<Value>((resolve, reject) => {
    settle.resolve = resolve;
    settle.reject = reject;
  });
  return { promise, ...settle };
};
