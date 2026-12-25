import { useEffect, useRef, useState } from "react";

/** The real width of an element. Drawings use it to keep their text at 14px on every screen. */
export function useWidth<T extends HTMLElement>(firstGuess: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(firstGuess);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}
