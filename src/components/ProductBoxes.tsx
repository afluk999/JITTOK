import ColourCard from "@/components/ColourCard";
import ProductBox from "@/components/ProductBox";
import { getColourName, groupColours } from "@/lib/colours";
import type { FirebaseProduct } from "@/lib/productService";

// The row of shirts used on the home page and the shop pages. Colours of the same shirt share one place,
// and come along from `all` when only one of them was chosen. With `separate` every colour gets its own card.
export default function ProductBoxes({ products, all, max, centred = false, separate = false }: { products: FirebaseProduct[]; all?: FirebaseProduct[]; max?: number; centred?: boolean; separate?: boolean }) {
  const styles = (separate ? products.map((product) => [product]) : groupColours(products, all)).slice(0, max);
  const alone = centred && styles.length === 1;
  return <div className={`jt-boxes${alone ? " jt-boxes--one" : centred && styles.length === 2 ? " jt-boxes--two" : centred && styles.length === 3 ? " jt-boxes--three" : ""}`}>
    {styles.map((colours) => colours.length === 1
      ? <ProductBox key={colours[0].slug} product={colours[0]} large={alone} />
      : <ColourCard key={colours[0].slug} name={colours[0].name} start={products.find(({ slug }) => colours.some((colour) => colour.slug === slug))?.slug} colours={colours.map((product) => ({ slug: product.slug, name: getColourName(product), card: <ProductBox product={product} large={alone} /> }))} />)}
  </div>;
}
