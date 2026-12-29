import Link from "next/link";
import ProductImage from "@/components/ProductImage";
import { formatPrice } from "@/lib/format";
import { getProductImage, getProductOriginalPrice, getProductSellingPrice, type FirebaseProduct } from "@/lib/productService";

const sizes = "(max-width: 760px) 46vw, 25vw";

// Best sellers: the shirt on white, a short line, the name, and the old price cut beside the new one.
export default function ProductBox({ product }: { product: FirebaseProduct }) {
  const front = getProductImage(product, "front");
  const back = getProductImage(product, "back");
  const original = getProductOriginalPrice(product);
  return <article className="jt-box">
    <Link href={`/product/${product.slug}`} className="jt-box__link">
      <span className="jt-box__photo">
        {front && <ProductImage src={front.url} alt="" sizes={sizes} />}
        {back && <ProductImage src={back.url} alt="" sizes={sizes} className="jt-card__back" />}
      </span>
      <h3 className="jt-box__name">{product.name}</h3>
      <p className="jt-box__price">
        {original !== null && <s><span className="jt-sr">Usual price </span>{formatPrice(original)}</s>}
        <span>{formatPrice(getProductSellingPrice(product))}</span>
      </p>
    </Link>
  </article>;
}
