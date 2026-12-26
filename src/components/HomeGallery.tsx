"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import type { GalleryItem } from "@/lib/contentService";
import { photoUrl } from "@/lib/photoUrl";
import type { FirebaseProduct } from "@/lib/productService";

const phone = "(max-width: 760px)";
const watchPhone = (changed: () => void) => {
  const query = window.matchMedia(phone);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/*
 * A street billboard on white, lit by lamps. It is made of upright strips with
 * three sides, like the real ones, so one turn shows the next photos.
 * Wide screens: three photos, three more, then the logo. Phones: two at a time.
 */
export default function HomeGallery({ items, products }: { items: GalleryItem[]; products: FirebaseProduct[] }) {
  const section = useRef<HTMLElement>(null);
  const near = useInView(section, { once: true, margin: "600px" });
  const lit = useInView(section, { once: true, amount: 0.45 });
  const visible = useInView(section, { amount: 0.3 });
  const still = useReducedMotion();
  const small = useSyncExternalStore(watchPhone, () => window.matchMedia(phone).matches, () => false);
  const [turn, setTurn] = useState(0);
  const [held, setHeld] = useState(false);

  const across = small ? 2 : 3;
  const stripsPerPhoto = small ? 7 : 8;
  const strips = across * stripsPerPhoto;
  const side = turn % 3;

  useEffect(() => {
    if (!visible || held || still) return;
    const timer = setTimeout(() => setTurn((value) => value + 1), side === 2 && !small ? 3200 : 5000);
    return () => clearTimeout(timer);
  }, [visible, held, still, turn, side, small]);

  const photos = Array.from({ length: 6 }, (_, index) => {
    const item = items[index];
    const link = item?.link || "/collections";
    return {
      link,
      url: near && item?.image ? photoUrl(item.image, 640) : "",
      name: products.find((product) => link === `/product/${product.slug}`)?.name,
    };
  });
  const shown = photos.slice(side * across, (side + 1) * across);

  return <section ref={section} className="jt jt-board" data-lit={lit} aria-label="The JITTOK look">
    <div className="jt-board__stand" onPointerEnter={(event) => { if (event.pointerType === "mouse") setHeld(true); }} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className="jt-board__lamps" aria-hidden="true">
        {Array.from({ length: across }, (_, index) => <i key={index} style={{ "--lamp": index } as CSSProperties} />)}
      </div>
      <div className="jt-board__frame">
        <div className="jt-board__screen" style={{ "--strips": strips } as CSSProperties}>
          <div className="jt-board__strips" aria-hidden="true">
            {Array.from({ length: strips }, (_, strip) => <div key={strip} style={{ "--strip": strip, "--turn": turn } as CSSProperties}>
              {[0, 1, 2].map((face) => {
                const photo = photos[face * across + Math.floor(strip / stripsPerPhoto)];
                const place = photo ? strip % stripsPerPhoto : strip;
                return <span key={face} style={{ "--face": face } as CSSProperties}>
                  <b className={photo ? undefined : "is-logo"} style={{ width: `${(photo ? stripsPerPhoto : strips) * 100}%`, left: `${place * -100}%`, ...(photo?.url ? { backgroundImage: `url("${photo.url}")` } : {}) }} />
                </span>;
              })}
            </div>)}
          </div>
          <div className="jt-board__light" aria-hidden="true">
            {Array.from({ length: across }, (_, index) => <i key={index} style={{ "--lamp": index, left: `${((index + 0.5) / across) * 100}%`, width: `${150 / across}%` } as CSSProperties} />)}
          </div>
          <div className="jt-board__links">
            {shown.length
              ? shown.map(({ link, name }, index) => <Link key={index} href={link} aria-label={name ?? "Shop the collection"}>{name ? <span>{name}</span> : null}</Link>)
              : <Link href="/collections" aria-label="Shop the collection"><span>Shop the collection</span></Link>}
          </div>
        </div>
      </div>
      <div className="jt-board__legs" aria-hidden="true"><i /><i /></div>
      <button type="button" className="jt-btn jt-board__turn" onClick={() => setTurn((value) => value + 1)}>Next photos</button>
    </div>
  </section>;
}
