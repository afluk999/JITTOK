import Link from "next/link";
import Price from "@/components/Price";
import ProductImage from "@/components/ProductImage";
import { mixProducts } from "@/lib/shopLines";
import { getProductImage, isProductSoldOut, type FirebaseProduct } from "@/lib/productService";

// Three by three: a mix from every collection, not more of the same tee.
export default function HomeProductGrid({ products }: { products: FirebaseProduct[] }) {
  const mixed = mixProducts(products.filter((product) => !isProductSoldOut(product)), 9);
  if (mixed.length < 3) return null;
  return <section className="jt jt-section" aria-labelledby="home-grid">
    <div className="jt-wrap">
      <div className="jt-head">
        <h2 id="home-grid" className="jt-title jt-title--section">Pick your fit</h2>
        <Link href="/collections" className="jt-link">View all</Link>
      </div>
      <div className="jt-nine">
        {mixed.slice(0, mixed.length - (mixed.length % 3)).map((product) => {
          const photo = getProductImage(product, "front");
          return <Link key={product.slug} href={`/product/${product.slug}`}>
            <span className="jt-nine__photo">{photo ? <ProductImage src={photo.url} alt="" sizes="33vw" style={{ objectFit: photo.fit, objectPosition: photo.position }} /> : null}</span>
            <span className="jt-card__name">{product.name}</span>
            <Price product={product} />
          </Link>;
        })}
      </div>
    </div>
  </section>;
}
