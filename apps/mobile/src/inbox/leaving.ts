/** Items whose answer or snooze has not reached the server yet. */
const leaving = new Set<string>();
const listeners = new Set<(id: string) => void>();

export const hasLeaving = () => leaving.size > 0;

export const startLeaving = (id: string) => {
  leaving.add(id);
  for (const listener of listeners) {
    listener(id);
  }
};

export const stopLeaving = (id: string) => {
  leaving.delete(id);
};

/** Tells a screen that the item it shows was answered or put off, from there or from a sheet over it. */
export const onLeaving = (listener: (id: string) => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
