"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import type { FilmPhoto } from "@/lib/contentService";
import { useInView } from "@/lib/motion";
import type { FirebaseProduct } from "@/lib/productService";

/*
 * One long row of photos that slides without end. The row is there twice, so
 * the second copy takes over exactly where the first one started. It rests
 * while it is off screen, under the mouse, or while a photo has the focus.
 */
export default function PhotoFilm({ photos, products }: { photos: FilmPhoto[]; products: FirebaseProduct[] }) {
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref);

  if (photos.length === 0) return null;
  // The row has to be wider than the screen, or a gap shows at the end of it.
  const row = Array.from({ length: Math.ceil(6 / photos.length) }).flatMap(() => photos);

  return <section ref={ref} className="jt jt-film" aria-label="JITTOK in photos">
    <div className="jt-film__row" data-moving={visible}>
      {[false, true].map((copy) => <ul key={String(copy)} aria-hidden={copy || undefined}>
        {row.map(({ src, width, height, slug }, index) => { const shirt = products.find((product) => product.slug === slug); return <li key={index}>
          <Link href={shirt ? `/product/${slug}` : "/collections"} tabIndex={copy ? -1 : undefined}>
            <Image src={src} width={width} height={height} alt={copy ? "" : shirt ? `Model wearing the ${shirt.name}` : "JITTOK style"} sizes={width > height ? "(max-width: 760px) 420px, 44vw" : "(max-width: 760px) 260px, 26vw"} />
          </Link>
        </li>; })}
      </ul>)}
    </div>
  </section>;
}
