"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

const TIMING: KeyframeAnimationOptions = { duration: 460, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };

// The box, shrunk and moved to where it was opened from.
function shrunk(box: Element, from: DOMRect): Keyframe {
  const full = box.getBoundingClientRect();
  const x = from.left + from.width / 2 - (full.left + full.width / 2);
  const y = from.top + from.height / 2 - (full.top + full.height / 2);
  return { opacity: 0, transform: `translate(${x}px, ${y}px) scale(${from.width / full.width}, ${from.height / full.height})` };
}

const OPEN: Keyframe = { opacity: 1, transform: "none" };

/*
 * The browser's own dialog: it traps focus and closes with Escape. With
 * `getOrigin` it grows out of that place and shrinks back into it.
 */
export default function Modal({ label, className = "", getOrigin, onClose, children }: {
  label: string; className?: string; getOrigin?: () => DOMRect | null; onClose: () => void; children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const origin = useRef(getOrigin);
  const closing = useRef(false);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const from = origin.current?.();
    if (from && dialog?.firstElementChild && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dialog.firstElementChild.animate([shrunk(dialog.firstElementChild, from), { opacity: 1, offset: 0.35 }, OPEN], TIMING);
    }
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, []);

  function close() {
    if (closing.current) return;
    closing.current = true;
    const box = ref.current?.firstElementChild;
    const to = getOrigin?.();
    if (!box || !to || matchMedia("(prefers-reduced-motion: reduce)").matches) { onClose(); return; }
    box.animate([OPEN, { opacity: 1, offset: 0.6 }, shrunk(box, to)], { ...TIMING, duration: 340, fill: "forwards" }).finished.then(onClose, onClose);
  }

  return createPortal(
    <dialog ref={ref} className={`jt jt-modal ${className}`} aria-label={label}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      {/* eslint-disable-next-line react-hooks/refs -- close only runs when something is pressed */}
      {typeof children === "function" ? children(close) : children}
    </dialog>, document.body);
}
