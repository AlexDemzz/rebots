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
