/** An address that only leads to the computer it is typed on. */
export const isOwnComputer = (origin: string) =>
  /^(?:.+\.)?localhost$|^127\.|^\[::1\]$|^0\.0\.0\.0$/u.test(
    new URL(origin).hostname
  );
