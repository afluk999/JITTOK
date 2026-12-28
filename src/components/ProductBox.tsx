import Link from "next/link";
import ProductImage from "@/components/ProductImage";
import { formatPrice } from "@/lib/format";
import { getProductImage, getProductSellingPrice, type FirebaseProduct } from "@/lib/productService";

export default function ProductBox({ product }: { product: FirebaseProduct }) {
  const front = getProductImage(product, "front");
  return <article className="jt-box">
    <Link href={`/product/${product.slug}`} className="jt-box__link">
      <span className="jt-box__photo">{front && <ProductImage src={front.url} alt="" sizes="(max-width: 760px) 46vw, 280px" />}</span>
      <h3 className="jt-card__name">{product.name}</h3>
      <p className="jt-price">{formatPrice(getProductSellingPrice(product))}</p>
    </Link>
  </article>;
}
