"use client";

import Link from "next/link";
import { useCallback, useRef, useState, type MouseEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import LineSheet from "@/components/LineSheet";
import ProductImage from "@/components/ProductImage";
import Reveal from "@/components/Reveal";
import type { ShopLine } from "@/lib/contentService";
import { getLineProducts } from "@/lib/shopLines";
import { getProductImage, type FirebaseProduct } from "@/lib/productService";

// Streetwear, Essentials, Utility. Each card opens out into its own page, the
// way an app opens from its icon, and folds back into the card when closed.
export default function ShopLines({ lines, products }: { lines: ShopLine[]; products: FirebaseProduct[] }) {
  const [openId, setOpenId] = useState("");
  const photos = useRef(new Map<string, HTMLSpanElement>());
  const open = lines.find((line) => line.id === openId);

  function imageOf(line: ShopLine) {
    const first = getLineProducts(line, products)[0];
    return line.image || (first && getProductImage(first, "front")?.url) || "";
  }

  function openLine(event: MouseEvent, id: string) {
    // Ctrl, middle and shift clicks still open the normal page in a new tab.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    setOpenId(id);
  }

  const getOrigin = useCallback(() => photos.current.get(openId)?.getBoundingClientRect() ?? null, [openId]);
  const close = useCallback(() => setOpenId(""), []);

  return <section className="jt" aria-label="Shop by category">
    <div className="jt-lines">
      {lines.map((line, index) => {
        const image = imageOf(line);
        return <Reveal key={line.id} delay={index * 0.12}>
          <Link href={`/collections?line=${line.id}`} className="jt-line" aria-haspopup="dialog" onClick={(event) => openLine(event, line.id)}>
            <span className="jt-line__photo" ref={(node) => { if (node) photos.current.set(line.id, node); }}>
              {image ? <ProductImage src={image} alt="" sizes="(max-width: 760px) 100vw, 33vw" /> : <span className="jt-placeholder">Photo coming soon</span>}
            </span>
            <span className="jt-line__text"><strong>{line.name}</strong><ArrowUpRight aria-hidden="true" /></span>
          </Link>
        </Reveal>;
      })}
    </div>
    {open ? <LineSheet line={open} image={imageOf(open)} products={getLineProducts(open, products)} getOrigin={getOrigin} onClosed={close} /> : null}
  </section>;
}
