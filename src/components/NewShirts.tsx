import ProductBox from "@/components/ProductBox";
import { newShirtSlugs } from "@/data/drop";
import type { FirebaseProduct } from "@/lib/productService";

// The newest shirts, right after the best sellers and in the same look.
export default function NewShirts({ products }: { products: FirebaseProduct[] }) {
  const shirts = newShirtSlugs.flatMap((slug) => products.find((product) => product.slug === slug) ?? []);
  if (shirts.length === 0) return null;

  return <section className="jt jt-section jt-bestsellers" aria-label="New shirts">
    <div className="jt-wrap">
      <div className="jt-boxes">{shirts.map((product) => <ProductBox key={product.slug} product={product} />)}</div>
    </div>
  </section>;
}
