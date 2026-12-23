/** Everything on screen is a function of the film's time, in seconds, so any frame can be drawn alone. */

export const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));

/** How far `time` is from `from` to `to`, between 0 and 1. */
export const progress = (time: number, from: number, to: number) =>
  clamp((time - from) / (to - from));

export const mix = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;

export const easeOut = (amount: number) => 1 - (1 - amount) ** 4;

export const easeInOut = (amount: number) =>
  amount < 0.5 ? 8 * amount ** 4 : 1 - (-2 * amount + 2) ** 4 / 2;

const POSES_PER_SECOND = 12;

/** Stop motion: which pose is held at `time`, counted from `start`. Negative before it. */
export const poseAt = (time: number, start: number) =>
  Math.floor((time - start) * POSES_PER_SECOND + 1e-6);

/** The value of the pose held at `time`; the last one stays. */
export const pose = <Value>(
  time: number,
  start: number,
  values: readonly [Value, ...Value[]]
): Value =>
  values[clamp(poseAt(time, start), 0, values.length - 1)] ?? values[0];

/** The frame of a stop-motion loop shown at `time`. */
export const frameAt = (holds: readonly number[], time: number) => {
  const cycle = holds.reduce((sum, hold) => sum + hold, 0);
  let left = (((time * 1000) % cycle) + cycle) % cycle;
  for (const [index, hold] of holds.entries()) {
    if (left < hold) {
      return index;
    }
    left -= hold;
  }
  return 0;
};

/** The last of these times that has come, if any has. They are in order. */
export const lastOf = (times: readonly number[], time: number) =>
  times[times.filter((at) => time >= at).length - 1];
