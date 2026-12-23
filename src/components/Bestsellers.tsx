"use client";

import Link from "next/link";
import { useState } from "react";
import { Pause, Play } from "lucide-react";
import MovingRow from "@/components/MovingRow";
import ProductCard from "@/components/ProductCard";
import type { FirebaseProduct } from "@/lib/productService";

// Products ticked as Best Seller in admin, in the order set there.
export default function BestSellers({ products }: { products: FirebaseProduct[] }) {
  const [paused, setPaused] = useState(false);
  const best = products.filter((product) => product.isBestSeller)
    .sort((a, b) => (a.bestSellerOrder ?? 999) - (b.bestSellerOrder ?? 999));
  if (best.length === 0) return null;

  const half = best.length >= 10 ? Math.ceil(best.length / 2) : best.length;
  const rows = [best.slice(0, half), best.slice(half)].filter((row) => row.length > 0);

  return <section className="jt jt-section" aria-labelledby="best-sellers">
    <div className="jt-wrap jt-head">
      <h2 id="best-sellers" className="jt-title jt-title--section">Best sellers</h2>
      <div className="jt-head__tools">
        <button type="button" className="jt-icon-btn" aria-label={paused ? "Play movement" : "Pause movement"} onClick={() => setPaused(!paused)}>
          {paused ? <Play size={17} /> : <Pause size={17} />}
        </button>
        <Link href="/collections" className="jt-link">View all</Link>
      </div>
    </div>
    <div className="jt-moving-rows">
      {rows.map((row, index) => (
        <MovingRow key={index} label={`Best sellers, row ${index + 1}`} reverse={index === 1} paused={paused}>
          {row.map((product) => <ProductCard key={product.slug} product={product} />)}
        </MovingRow>
      ))}
    </div>
  </section>;
}
