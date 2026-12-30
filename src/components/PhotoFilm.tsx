"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { useInView } from "@/lib/motion";

const photos = [
  { src: "/drop/hero-phone-call.jpg", width: 1402, height: 1122, slug: "camo-raglan-long-sleeve", name: "Camo Raglan" },
  { src: "/drop/model-black-3.jpg", width: 1024, height: 1365, slug: "black-crewneck-long-sleeve", name: "Black Crewneck" },
  { src: "/drop/model-ivory.jpg", width: 1086, height: 1448, slug: "ivory-crewneck-long-sleeve", name: "Ivory Crewneck" },
  { src: "/drop/model-camo-close.jpg", width: 1086, height: 1448, slug: "camo-raglan-long-sleeve", name: "Camo Raglan" },
  { src: "/drop/model-black-1.jpg", width: 1024, height: 1365, slug: "black-crewneck-long-sleeve", name: "Black Crewneck" },
  { src: "/drop/model-camo-side.jpg", width: 1086, height: 1448, slug: "camo-raglan-long-sleeve", name: "Camo Raglan" },
  { src: "/drop/model-black-2.jpg", width: 1024, height: 1365, slug: "black-crewneck-long-sleeve", name: "Black Crewneck" },
];

/*
 * One long row of photos that slides without end. The row is there twice, so
 * the second copy takes over exactly where the first one started. It rests
 * while it is off screen, under the mouse, or while a photo has the focus.
 */
export default function PhotoFilm() {
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref);

  return <section ref={ref} className="jt jt-film" aria-label="JITTOK in photos">
    <div className="jt-film__row" data-moving={visible}>
      {[false, true].map((copy) => <ul key={String(copy)} aria-hidden={copy || undefined}>
        {photos.map(({ src, width, height, slug, name }) => <li key={src}>
          <Link href={`/product/${slug}`} tabIndex={copy ? -1 : undefined}>
            <Image src={src} width={width} height={height} alt={copy ? "" : `Model wearing the ${name}`} sizes={width > height ? "(max-width: 760px) 420px, 44vw" : "(max-width: 760px) 260px, 26vw"} />
          </Link>
        </li>)}
      </ul>)}
    </div>
  </section>;
}
