import { useEffect, useState } from "react";

/** The time, refreshed every `interval` ms while the screen is mounted. */
export const useNow = (interval: number) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return now;
};

/** Whether a moment is still to come. Renders once, when it passes. */
export const useIsAhead = (moment: Date | null) => {
  const [now, setNow] = useState(() => Date.now());
  const at = moment?.getTime() ?? 0;
  useEffect(() => {
    const timer = setTimeout(
      // A timer can go off a moment early, and this one runs only once.
      () => setNow(Math.max(at, Date.now())),
      Math.max(0, at - Date.now())
    );
    return () => clearTimeout(timer);
  }, [at]);
  return at > now;
};
