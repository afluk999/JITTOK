"use client";

import { Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { useInView } from "@/lib/motion";

// Enough copies to fill a very wide screen. Each row holds them twice, so it starts again without a jump.
const COPIES = Array.from({ length: 12 }, (_, index) => index);

function Row({ children, name }: { children: ReactNode; name: string }) {
  return <span className={`jt-rows__row jt-rows__row--${name}`}><span>{COPIES.map((copy) => <span key={copy}>{children}</span>)}</span></span>;
}

/*
 * Two rows that slide past each other: the JITTOKCULTURE mark, and the way to
 * the collection. The whole part is one link. It rests while it is off screen.
 */
export default function BrandRows() {
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref);

  return <section ref={ref} className="jt jt-rows" data-moving={visible} aria-label="JITTOK CULTURE">
    <Link href="/collections" aria-label="Shop the collection">
      <Row name="mark"><Image src="/drop/jittokculture-black.webp" alt="" width={1200} height={220} sizes="(max-width: 760px) 300px, 640px" /></Row>
      <Row name="shop">Shop the collection<Star aria-hidden="true" fill="currentColor" strokeWidth={0} /></Row>
    </Link>
  </section>;
}
