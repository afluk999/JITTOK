"use client";

import { useEffect, useState, type RefObject } from "react";

// Whether an element is on screen. With `once` it stays true after the first time.
export function useInView(ref: RefObject<Element | null>, { once = false, margin = "0px", amount = 0 } = {}) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const seen = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      if (entry.isIntersecting && once) seen.disconnect();
    }, { rootMargin: margin, threshold: amount });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, [ref, once, margin, amount]);
  return inView;
}
