"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import Price from "@/components/Price";
import ProductImage from "@/components/ProductImage";
import QuickView from "@/components/QuickView";
import { getProductImage, getProductSizes, isProductSoldOut, type FirebaseProduct } from "@/lib/productService";

// A plain box with everything needed to buy: photo, name, sizes, price, offer and button.
export default function ProductBox({ product, offer }: { product: FirebaseProduct; offer: string }) {
  const [choosing, setChoosing] = useState(false);
  const box = useRef<HTMLElement>(null);
  const soldOut = isProductSoldOut(product);
  const front = getProductImage(product, "front");

  return <article className="jt-box" ref={box}>
    <Link href={`/product/${product.slug}`} className="jt-box__link">
      <span className="jt-box__photo">{front ? <ProductImage src={front.url} alt="" sizes="(max-width: 760px) 46vw, 400px" /> : null}</span>
      <h3 className="jt-card__name">{product.name}</h3>
      {product.variant ? <p className="jt-card__variant">{product.variant}</p> : null}
      <div className="jt-box__row">
        <Price product={product} />
        <p className="jt-box__sizes"><span className="jt-sr">Sizes: </span>{getProductSizes(product).map((size) => <span key={size} data-out={product.sizeStock?.[size] === 0}>{size}</span>)}</p>
      </div>
      {offer && !soldOut ? <p className="jt-box__offer">{offer}</p> : null}
    </Link>
    <button type="button" className="jt-btn" disabled={soldOut} aria-label={soldOut ? `${product.name} is sold out` : `Add ${product.name} to cart`} onClick={() => setChoosing(true)}>{soldOut ? "Sold out" : "Add to cart"}</button>
    {choosing ? <QuickView product={product} getOrigin={() => box.current?.getBoundingClientRect() ?? null} onClose={() => setChoosing(false)} /> : null}
  </article>;
}
