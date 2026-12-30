import Link from "next/link";
import ProductBoxes from "@/components/ProductBoxes";
import type { FirebaseProduct } from "@/lib/productService";

const MAX_FEATURED = 4;

export default function BestSellers({ products }: { products: FirebaseProduct[] }) {
  const best = products.filter((product) => product.isBestSeller)
    .sort((a, b) => (a.bestSellerOrder ?? 999) - (b.bestSellerOrder ?? 999));
  if (best.length === 0) return null;

  return <section className="jt jt-section jt-bestsellers" aria-labelledby="best-sellers">
    <div className="jt-wrap">
      <div className="jt-head">
        <h2 id="best-sellers" className="jt-sr">Best sellers</h2>
        <Link href="/collections" className="jt-link">View all</Link>
      </div>
      <ProductBoxes products={best} max={MAX_FEATURED} />
    </div>
  </section>;
}
