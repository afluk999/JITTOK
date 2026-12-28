"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import ProductImage from "@/components/ProductImage";
import type { ShopLine } from "@/lib/contentService";
import { getProductImage, type FirebaseProduct } from "@/lib/productService";
import { getLineProducts } from "@/lib/shopLines";

const FAR = -1500; // how far back a card starts, in px

// 0 to 1, going slightly past 1 before it settles, so the card seems to jump out.
const jump = (t: number) => 1 + 2.3 * (t - 1) ** 3 + 1.3 * (t - 1) ** 2;

/*
 * Streetwear, Essentials and Utility as three big photos. They wait far away and
 * come forward with the scroll until they fill the screen: one after the other
 * across a wide screen, and each as it comes up on a phone. A photo is a link.
 */
export default function CategoryCards({ lines, products }: { lines: ShopLine[]; products: FirebaseProduct[] }) {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const box = section.current;
    if (!box) return;
    const places = [...box.querySelectorAll<HTMLElement>(".jt-jump__place")];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 760px)");
    let frame = 0;

    const draw = () => {
      frame = 0;
      const screen = window.innerHeight;
      const scrolled = (screen * 0.35 - box.getBoundingClientRect().top) / (screen * 1.2);
      const progress = places.map((place, index) => {
        if (still.matches) return 1;
        if (phone.matches) return (screen - place.getBoundingClientRect().top) / (screen * 0.8);
        return (scrolled - index * 0.24) / 0.5;
      });
      places.forEach((place, index) => {
        const card = place.firstElementChild as HTMLElement;
        const t = Math.min(1, Math.max(0, progress[index]));
        card.style.transform = t === 1 ? "none" : `translateZ(${FAR * (1 - jump(t))}px)`;
      });
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };

    // Only listens to the scroll while the cards are near.
    const near = new IntersectionObserver(([entry]) => {
      window.removeEventListener("scroll", ask);
      if (entry.isIntersecting) window.addEventListener("scroll", ask, { passive: true });
      ask();
    }, { rootMargin: "200px 0px" });
    near.observe(box);
    window.addEventListener("resize", ask);
    return () => {
      near.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, []);

  return <section ref={section} className="jt jt-jump" aria-label="Shop by category">
    <div className="jt-jump__stage">
      {lines.map((line) => {
        const first = getLineProducts(line, products)[0];
        const image = line.image || (first && getProductImage(first, "front")?.url);
        return <div key={line.id} className="jt-jump__place">
          <Link href={`/collections?line=${line.id}`} className="jt-jump__card" aria-label={`Shop ${line.name}`}>
            {image ? <ProductImage src={image} alt="" width={1122} height={1402} sizes="(max-width: 760px) 100vw, 33vw" /> : <span className="jt-placeholder">{line.name}</span>}
          </Link>
        </div>;
      })}
    </div>
  </section>;
}
