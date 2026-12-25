import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import Reveal from "@/components/Reveal";
import type { FirebaseProduct } from "@/lib/productService";

const POSITIONS = 12;

/*
 * Two rows of six. Products ticked as Best Seller in admin come first, in the
 * order set there. While there are fewer than twelve, the open positions show
 * the same shirts in other photos, never the same photo twice.
 */
function fillPositions(best: FirebaseProduct[]) {
  const positions: Array<{ product: FirebaseProduct; photo?: string }> = best.slice(0, POSITIONS).map((product) => ({ product }));
  const longest = Math.max(...best.map((product) => product.images.length));
  // Photos of people first (the third photo onwards), then the backs.
  for (const index of [...Array.from({ length: Math.max(longest - 2, 0) }, (_, place) => place + 2), 1]) {
    for (const product of best) {
      if (positions.length < POSITIONS && product.images[index]) positions.push({ product, photo: product.images[index] });
    }
  }
  return positions;
}

export default function BestSellers({ products }: { products: FirebaseProduct[] }) {
  const best = products.filter((product) => product.isBestSeller)
    .sort((a, b) => (a.bestSellerOrder ?? 999) - (b.bestSellerOrder ?? 999));
  if (best.length === 0) return null;

  return <section className="jt jt-section" aria-labelledby="best-sellers">
    <div className="jt-wrap">
      <div className="jt-head">
        <h2 id="best-sellers" className="jt-title jt-title--section">Best sellers</h2>
        <Link href="/collections" className="jt-link">View all</Link>
      </div>
      <div className="jt-best">
        {fillPositions(best).map(({ product, photo }, index) => (
          <Reveal key={index} delay={(index % 6) * 0.06}><ProductCard product={product} photo={photo} shop /></Reveal>
        ))}
      </div>
    </div>
  </section>;
}
