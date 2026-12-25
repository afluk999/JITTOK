"use client";

import Link from "next/link";
import { useState } from "react";
import { Pause, Play } from "lucide-react";
import MovingRow from "@/components/MovingRow";
import Price from "@/components/Price";
import ProductImage from "@/components/ProductImage";
import { getProductImage, isProductSoldOut, type FirebaseProduct } from "@/lib/productService";

// One long row of shirts that keeps moving and never reaches an end.
export default function Showcase({ products }: { products: FirebaseProduct[] }) {
  const [paused, setPaused] = useState(false);
  const shown = products.filter((product) => !isProductSoldOut(product)).slice(0, 12);
  if (shown.length === 0) return null;

  return <section className="jt jt-showcase" aria-labelledby="showcase">
    <div className="jt-wrap jt-head">
      <h2 id="showcase" className="jt-title jt-title--section">New drop</h2>
      <button type="button" className="jt-icon-btn" aria-label={paused ? "Play movement" : "Pause movement"} onClick={() => setPaused(!paused)}>
        {paused ? <Play size={17} /> : <Pause size={17} />}
      </button>
    </div>
    <MovingRow label="New drop" paused={paused} loop>
      {shown.map((product) => {
        const photo = getProductImage(product, "front");
        return <Link key={product.slug} href={`/product/${product.slug}`} className="jt-showcase__item">
          {photo ? <ProductImage src={photo.url} alt="" sizes="(max-width: 760px) 74vw, 400px" /> : <span className="jt-placeholder">Photo coming soon</span>}
          <span className="jt-showcase__info"><span className="jt-card__name">{product.name}</span><Price product={product} /></span>
        </Link>;
      })}
    </MovingRow>
  </section>;
}
