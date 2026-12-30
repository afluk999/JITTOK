import ProductBoxes from "@/components/ProductBoxes";
import type { FirebaseProduct } from "@/lib/productService";

// A row of chosen shirts, in the same look as the best sellers.
export default function NewShirts({ products, slugs, label }: { products: FirebaseProduct[]; slugs: string[]; label: string }) {
  const shirts = slugs.flatMap((slug) => products.find((product) => product.slug === slug) ?? []);
  if (shirts.length === 0) return null;

  return <section className="jt jt-section jt-bestsellers" aria-label={label}>
    <div className="jt-wrap">
      <ProductBoxes products={shirts} all={products} centred />
    </div>
  </section>;
}
