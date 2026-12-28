"use client";

import { useEffect, useRef } from "react";

const GLIDE_MS = 750;
// A trackpad keeps sending scroll after the fingers are off, weaker and weaker.
const FADING_MS = 1500;
const STEADY_MS = 400;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/*
 * PC: one scroll down on the home screen brings the row of categories all the
 * way up. Only wheels and trackpads, and only above the row: scrolling up,
 * past the row, or on a touch screen stays the browser's own.
 */
export default function RowGlide() {
  const mark = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stack = mark.current?.closest<HTMLElement>(".jt-stack");
    const hero = stack?.querySelector<HTMLElement>(".home-hero");
    if (!stack || !hero) return;
    const pc = window.matchMedia("(min-width: 900px) and (prefers-reduced-motion: no-preference)");
    const top = () => Math.round(stack.getBoundingClientRect().top + window.scrollY + hero.offsetHeight);
    let frame = 0;
    let listening = false;
    let arrived = -Infinity;
    let last = { at: 0, size: 0 };

    const stop = () => { cancelAnimationFrame(frame); frame = 0; };

    const glide = () => {
      const from = window.scrollY;
      const to = top();
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / GLIDE_MS));
        window.scrollTo({ top: from + (to - from) * ease(t), behavior: "instant" });
        if (t < 1) { frame = requestAnimationFrame(step); return; }
        frame = 0;
        arrived = now;
        window.setTimeout(update, FADING_MS);
      };
      frame = requestAnimationFrame(step);
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.defaultPrevented || document.body.style.overflow === "hidden") return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (event.deltaY <= 0) { stop(); arrived = -Infinity; return; }
      const now = performance.now();
      const since = now - arrived;
      const leftover = now - last.at < 100 && event.deltaY <= last.size * 1.2 && since < (event.deltaY < last.size ? FADING_MS : STEADY_MS);
      last = { at: now, size: event.deltaY };
      if (frame || leftover) event.preventDefault();
      else if (window.scrollY < top() - 2) { event.preventDefault(); glide(); }
    };

    // The listener is only there while it is needed, so the rest of the page scrolls untouched.
    function update() {
      const needed = pc.matches && (frame !== 0 || performance.now() - arrived < FADING_MS || window.scrollY < top() - 2);
      if (needed === listening) return;
      listening = needed;
      if (needed) window.addEventListener("wheel", onWheel, { passive: false });
      else window.removeEventListener("wheel", onWheel);
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    pc.addEventListener("change", update);
    return () => {
      stop();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      pc.removeEventListener("change", update);
    };
  }, []);

  return <span ref={mark} hidden />;
}
