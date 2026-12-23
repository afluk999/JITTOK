import Link from "next/link";
import ProductImage from "@/components/ProductImage";
import type { ShopLine } from "@/lib/contentService";
import { getLineProducts } from "@/lib/shopLines";
import { getProductImage, type FirebaseProduct } from "@/lib/productService";

// Streetwear, Essentials, Utility: each photo opens its own set of products.
export default function ShopLines({ lines, products }: { lines: ShopLine[]; products: FirebaseProduct[] }) {
  return <section className="jt" aria-label="Shop by category">
    <div className="jt-lines">
      {lines.map((line) => {
        const inLine = getLineProducts(line, products);
        const image = line.image || (inLine[0] && getProductImage(inLine[0], "front")?.url) || "";
        const text = <span className="jt-line__text">
          <strong>{line.name}</strong>
          {line.tagline ? <span>{line.tagline}</span> : null}
          <em>{inLine.length > 0 ? `Shop ${line.name.toLowerCase()}` : "Coming soon"}</em>
        </span>;
        const photo = image ? <ProductImage src={image} alt="" sizes="(max-width: 760px) 100vw, 33vw" /> : null;
        return inLine.length > 0
          ? <Link key={line.id} href={`/collections?line=${line.id}`} className="jt-line">{photo}{text}</Link>
          : <div key={line.id} className={`jt-line${image ? "" : " jt-line--soon"}`}>{photo}{text}</div>;
      })}
    </div>
  </section>;
}
