// Promise.withResolvers ships in the Workers runtime and in Node, but not in
// the ES2022 lib this app type-checks with.
interface PromiseWithResolvers<T> {
  promise: Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
}

interface PromiseConstructor {
  withResolvers: <T>() => PromiseWithResolvers<T>;
}
