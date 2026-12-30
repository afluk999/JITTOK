import Link from "next/link";
import ProductImage from "@/components/ProductImage";
import { formatPrice } from "@/lib/format";
import { getProductImage, getProductOriginalPrice, getProductSellingPrice, isProductSoldOut, type FirebaseProduct } from "@/lib/productService";

// The home page and the collection pages: the shirt on white, a short line, the name, and the old price cut beside the new one.
export default function ProductBox({ product, large = false }: { product: FirebaseProduct; large?: boolean }) {
  const sizes = large ? "(max-width: 899px) 78vw, 36vw" : "(max-width: 760px) 46vw, 25vw";
  const front = getProductImage(product, "front");
  const back = getProductImage(product, "back");
  const original = getProductOriginalPrice(product);
  const soldOut = isProductSoldOut(product);
  return <article className={`jt-box${soldOut ? " jt-box--out" : ""}`}>
    <Link href={`/product/${product.slug}`} className="jt-box__link">
      <span className="jt-box__photo">
        {front && <ProductImage src={front.url} alt="" sizes={sizes} style={{ objectFit: front.fit, objectPosition: front.position }} />}
        {back && <ProductImage src={back.url} alt="" sizes={sizes} className="jt-card__back" style={{ objectFit: back.fit, objectPosition: back.position }} />}
      </span>
      <h3 className="jt-box__name">{product.name}</h3>
      <p className="jt-box__price">
        {original !== null && <s><span className="jt-sr">Usual price </span>{formatPrice(original)}</s>}
        <span>{formatPrice(getProductSellingPrice(product))}</span>
        {soldOut && <span>Sold out</span>}
      </p>
    </Link>
  </article>;
}
