import ColourCard from "@/components/ColourCard";
import ProductBox from "@/components/ProductBox";
import { getColourName, groupColours } from "@/lib/colours";
import type { FirebaseProduct } from "@/lib/productService";

// The row of shirts used on the home page and the shop pages. Colours of the same shirt share one place.
export default function ProductBoxes({ products, max, centred = false }: { products: FirebaseProduct[]; max?: number; centred?: boolean }) {
  const styles = groupColours(products).slice(0, max);
  return <div className={centred && styles.length === 2 ? "jt-boxes jt-boxes--two" : "jt-boxes"}>
    {styles.map((colours) => colours.length === 1
      ? <ProductBox key={colours[0].slug} product={colours[0]} />
      : <ColourCard key={colours[0].slug} name={colours[0].name} colours={colours.map((product) => ({ slug: product.slug, name: getColourName(product), card: <ProductBox product={product} /> }))} />)}
  </div>;
}
