import { useEffect, useRef, useState } from "react";

/** Whether the page has left its top, which `topRef` marks: true once that element is out of view. */
export const useScrolled = () => {
  const topRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!topRef.current) {
      return;
    }
    const observer = new IntersectionObserver(([entry]) =>
      setScrolled(!entry?.isIntersecting)
    );
    observer.observe(topRef.current);
    return () => observer.disconnect();
  }, []);

  return { topRef, scrolled };
};
