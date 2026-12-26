import { formatPrice } from "@/lib/format";
import { getProductOriginalPrice, getProductSellingPrice, type FirebaseProduct } from "@/lib/productService";

export default function Price({ product }: { product: FirebaseProduct }) {
  const price = getProductSellingPrice(product);
  const original = getProductOriginalPrice(product);
  return <p className="jt-price">
    <span>{formatPrice(price)}</span>
    {original !== null ? <>
      <s><span className="jt-sr">Usual price </span>{formatPrice(original)}</s>
      <em>{Math.round(((original - price) / original) * 100)}% off</em>
    </> : null}
  </p>;
}
