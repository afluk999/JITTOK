import Link from "next/link";
import ProductBox from "@/components/ProductBox";
import type { CheckoutSettings } from "@/lib/checkout";
import type { FirebaseProduct } from "@/lib/productService";

const BOXES = 6;

/*
 * Six plain boxes: up to five products and one box that opens the whole shop.
 * Products ticked as Best Seller in admin, in the order set there.
 */
export default function BestSellers({ products, checkout }: { products: FirebaseProduct[]; checkout: CheckoutSettings }) {
  const best = products.filter((product) => product.isBestSeller)
    .sort((a, b) => (a.bestSellerOrder ?? 999) - (b.bestSellerOrder ?? 999));
  if (best.length === 0) return null;
  const offer = checkout.prepaidEnabled && checkout.prepaidShipping === 0 ? "Free shipping when you pay online" : "";

  return <section className="jt jt-section" aria-labelledby="best-sellers">
    <div className="jt-wrap">
      <div className="jt-head">
        <h2 id="best-sellers" className="jt-title jt-title--section">Best sellers</h2>
        <Link href="/collections" className="jt-link">View all</Link>
      </div>
      <div className="jt-boxes">
        {best.slice(0, BOXES - 1).map((product) => <ProductBox key={product.slug} product={product} offer={offer} />)}
        <Link href="/collections" className="jt-box jt-box--all"><strong className="jt-title">See all shirts</strong><span>Open the shop</span></Link>
      </div>
    </div>
  </section>;
}
