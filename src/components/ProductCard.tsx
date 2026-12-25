"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Heart, Plus } from "lucide-react";
import ProductImage from "@/components/ProductImage";
import QuickView from "@/components/QuickView";
import Price from "@/components/Price";
import { getProductId } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { getProductImage, getProductSizes, isProductSoldOut, type FirebaseProduct } from "@/lib/productService";

function getTag(product: FirebaseProduct) {
  if (isProductSoldOut(product)) return { label: "Sold out", dark: true };
  if (product.badge === "new") return { label: "New", dark: false };
  if (product.badge === "limited") return { label: "Limited", dark: false };
  if (product.badge === "bestseller") return { label: "Best seller", dark: false };
  if (product.stock <= 3) return { label: `Only ${product.stock} left`, dark: false };
  return null;
}

// The one product card used on every shopping page. `photo` shows another photo
// than the front, and `shop` adds the sizes and a Shop now button.
export default function ProductCard({ product, photo, shop = false }: { product: FirebaseProduct; photo?: string; shop?: boolean }) {
  const { toggle, isWishlisted } = useWishlist();
  const [quickOpen, setQuickOpen] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  const id = getProductId(product);
  const liked = isWishlisted(id);
  const soldOut = isProductSoldOut(product);
  const main = getProductImage(product, "front");
  const front = photo ? { url: photo, fit: "cover" as const, position: "50% 50%" } : main;
  const back = photo ? main : getProductImage(product, "back");
  const tag = getTag(product);
  const href = `/product/${product.slug}`;
  const sizes = "(max-width: 760px) 68vw, (max-width: 1100px) 33vw, 25vw";

  return (
    <article className={`jt-card${soldOut ? " jt-card--out" : ""}`}>
      <div className="jt-card__frame" ref={frame}>
        <Link href={href} className="jt-card__photo" aria-label={product.name}>
          {front ? <ProductImage src={front.url} alt="" sizes={sizes} style={{ objectFit: front.fit, objectPosition: front.position }} /> : null}
          {back ? <ProductImage className="jt-card__back" src={back.url} alt="" sizes={sizes} style={{ objectFit: back.fit, objectPosition: back.position }} /> : null}
          {tag ? <span className={`jt-card__tag${tag.dark ? " jt-card__tag--dark" : ""}`}>{tag.label}</span> : null}
        </Link>
        <button type="button" className="jt-icon-btn jt-card__heart" aria-pressed={liked}
          aria-label={`${liked ? "Remove" : "Save"} ${product.name}`} onClick={() => toggle(id)}>
          <Heart size={18} strokeWidth={1.7} fill={liked ? "currentColor" : "none"} />
        </button>
        <button type="button" className="jt-card__quick" aria-label={`Quick view ${product.name}`} onClick={() => setQuickOpen(true)}>
          <Plus size={18} aria-hidden="true" /><span>Quick view</span>
        </button>
      </div>
      <Link href={href} className="jt-card__info">
        <h3 className="jt-card__name">{product.name}</h3>
        {product.variant ? <p className="jt-card__variant">{product.variant}</p> : null}
        <Price product={product} />
        {shop ? <p className="jt-card__sizes"><span className="jt-sr">Sizes: </span>{getProductSizes(product).map((size) => <span key={size} data-out={product.sizeStock?.[size] === 0}>{size}</span>)}</p> : null}
      </Link>
      {shop ? <Link href={href} className="jt-btn jt-card__shop" aria-label={`Shop now: ${product.name}`}>{soldOut ? "See details" : "Shop now"}</Link> : null}
      {quickOpen ? <QuickView product={product} getOrigin={() => frame.current?.getBoundingClientRect() ?? null} onClose={() => setQuickOpen(false)} /> : null}
    </article>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return <div className="jt-grid" role="status" aria-label="Loading products">
    {Array.from({ length: count }, (_, index) => <div key={index} className="jt-skeleton" />)}
  </div>;
}
