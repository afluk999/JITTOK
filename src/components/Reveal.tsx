"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { useInView } from "@/lib/motion";

// Lets something rise into place the first time it is scrolled to.
export default function Reveal({ className = "", delay = 0, children }: { className?: string; delay?: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, margin: "0px 0px -6% 0px" });
  return <div ref={box} className={`jt-reveal ${className}`} data-seen={seen} style={{ "--wait": `${delay}s` } as CSSProperties}>{children}</div>;
}
