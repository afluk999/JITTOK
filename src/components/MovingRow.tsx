"use client";

import { useEffect, useRef, type ReactNode } from "react";

/*
 * A row that drifts sideways by itself and can still be swiped or scrolled.
 * It waits while someone is pointing at it, touching it or using the keyboard
 * in it, and stays still for people who ask their device for less motion.
 * With `loop` the items are repeated, so the row never reaches an end.
 */
export default function MovingRow({ label, paused, loop = false, children }: { label: string; paused: boolean; loop?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const row = ref.current;
    if (!row || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let last = 0;
    let holdUntil = 0;
    let visible = false;
    let position = row.scrollLeft;
    let direction = 1;

    const hold = () => { holdUntil = performance.now() + 2500; };
    const step = (time: number) => {
      frame = requestAnimationFrame(step);
      const elapsed = Math.min(time - last, 50);
      last = time;
      const end = row.scrollWidth - row.clientWidth;
      if (!visible || end <= 0) return;
      if (time < holdUntil || row.matches(":hover") && window.matchMedia("(hover: hover)").matches || row.contains(document.activeElement) || document.querySelector("dialog[open]")) {
        position = row.scrollLeft;
        return;
      }
      position += direction * elapsed * 0.045;
      if (loop) {
        const [first, second] = row.children as HTMLCollectionOf<HTMLElement>;
        const length = second.offsetLeft - first.offsetLeft;
        if (position >= length) position -= length;
      } else {
        if (position >= end) { position = end; direction = -1; }
        if (position <= 0) { position = 0; direction = 1; }
      }
      row.scrollLeft = position;
    };

    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    observer.observe(row);
    row.addEventListener("touchstart", hold, { passive: true });
    row.addEventListener("touchmove", hold, { passive: true });
    row.addEventListener("wheel", hold, { passive: true });
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      row.removeEventListener("touchstart", hold);
      row.removeEventListener("touchmove", hold);
      row.removeEventListener("wheel", hold);
    };
  }, [paused, loop]);

  // The repeats are for the eye only: screen readers and the Tab key skip them.
  return <div ref={ref} className="jt-moving" role="group" aria-label={label}>
    {loop ? [0, 1, 2].map((copy) => <div key={copy} className="jt-moving__set" aria-hidden={copy > 0} ref={(node) => {
      node?.querySelectorAll("a").forEach((link) => { link.tabIndex = copy > 0 ? -1 : 0; });
    }}>{children}</div>) : children}
  </div>;
}
