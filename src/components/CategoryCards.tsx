import Link from "next/link";
import ProductImage from "@/components/ProductImage";
import type { ShopLine } from "@/lib/contentService";
import { getProductImage, type FirebaseProduct } from "@/lib/productService";
import { getLineProducts } from "@/lib/shopLines";

/*
 * Streetwear, Essentials and Utility as full screens. Each one stays put while
 * the next slides over it, starting with the hero. The browser does this by
 * itself (position: sticky), see .jt-stack. A photo is a link to its category.
 */
export default function CategoryCards({ lines, products }: { lines: ShopLine[]; products: FirebaseProduct[] }) {
  return <>
    {lines.map((line) => {
      const first = getLineProducts(line, products)[0];
      const image = line.image || (first && getProductImage(first, "front")?.url);
      return <Link key={line.id} href={`/collections?line=${line.id}`} className="jt-stack__card" data-line={line.id} aria-label={`Shop ${line.name}`}>
        {image ? <>
          {/* Phones are taller than the photo, so a soft copy of it fills the rest and the word stays whole. */}
          <ProductImage src={image} alt="" width={1122} height={1402} sizes="64px" className="jt-stack__soft" />
          <ProductImage src={image} alt="" width={1122} height={1402} sizes="(max-width: 760px) 112vw, 100vw" className="jt-stack__photo" />
        </> : <span className="jt-placeholder">{line.name}</span>}
      </Link>;
    })}
  </>;
}
