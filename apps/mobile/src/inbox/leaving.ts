/** Items whose answer or snooze has not reached the server yet. */
const leaving = new Set<string>();

export const hasLeaving = () => leaving.size > 0;

export const startLeaving = (id: string) => {
  leaving.add(id);
};

export const stopLeaving = (id: string) => {
  leaving.delete(id);
};
