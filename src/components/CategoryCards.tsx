import Link from "next/link";
import ProductImage from "@/components/ProductImage";
import type { ShopLine } from "@/lib/contentService";
import { getProductImage, type FirebaseProduct } from "@/lib/productService";
import { getLineProducts } from "@/lib/shopLines";

/*
 * Streetwear, Essentials and Utility, sliding over the hero while scrolling.
 * Phones: full screens, each one covering the one before. PC: one row of three
 * that rises together. The browser does this by itself (position: sticky), see
 * .jt-stack. A photo is a link to its category.
 */
export default function CategoryCards({ lines, products }: { lines: ShopLine[]; products: FirebaseProduct[] }) {
  return <div className="jt-stack__row">
    {lines.map((line) => {
      const first = getLineProducts(line, products)[0];
      const image = line.image || (first && getProductImage(first, "front")?.url);
      return <Link key={line.id} href={`/collections?line=${line.id}`} className="jt-stack__card" data-line={line.id} aria-label={`Shop ${line.name}`}>
        {image ? <>
          {/* The card is often taller than the photo, so a soft copy of it fills the rest and nobody is cut off. */}
          <ProductImage src={image} alt="" width={1122} height={1402} sizes="64px" className="jt-stack__soft" />
          <ProductImage src={image} alt="" width={1122} height={1402} sizes="(max-width: 760px) 145vw, (max-width: 899px) 100vw, 42vw" className="jt-stack__photo" />
          <span className="jt-stack__name">{line.name}</span>
        </> : <span className="jt-placeholder">{line.name}</span>}
      </Link>;
    })}
  </div>;
}
