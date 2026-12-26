"use client";

import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";
import Modal from "@/components/Modal";
import Price from "@/components/Price";
import ProductImage from "@/components/ProductImage";
import SizePicker from "@/components/SizePicker";
import { useCart } from "@/context/CartContext";
import { getProductSizes, isProductSoldOut, type FirebaseProduct } from "@/lib/productService";

export default function QuickView({ product, getOrigin, onClose }: { product: FirebaseProduct; getOrigin?: () => DOMRect | null; onClose: () => void }) {
  const { addToCart } = useCart();
  const sizes = getProductSizes(product);
  const [size, setSize] = useState(sizes.length === 1 ? sizes[0] : "");
  const [needsSize, setNeedsSize] = useState(false);
  const [added, setAdded] = useState(false);
  const soldOut = isProductSoldOut(product);

  function add() {
    if (!size) { setNeedsSize(true); return; }
    addToCart(product, size, 1);
    setAdded(true);
  }

  return <Modal label={`Quick view: ${product.name}`} getOrigin={getOrigin} onClose={onClose}>{(close) =>
    <div className="jt-quick">
      <button type="button" className="jt-icon-btn jt-quick__close" aria-label="Close quick view" onClick={close}><X size={20} /></button>
      <div className="jt-quick__photos" tabIndex={0} aria-label="Product photos, swipe to see more">
        {product.images.slice(0, 4).map((image, index) => (
          <ProductImage key={image + index} src={image} alt={`${product.name}, photo ${index + 1}`} sizes="(max-width: 640px) 100vw, 470px" />
        ))}
      </div>
      <div className="jt-quick__info">
        <div>
          <h2>{product.name}</h2>
          {product.variant ? <p className="jt-card__variant">{product.variant}</p> : null}
          <Price product={product} />
        </div>
        <div>
          <p className="jt-buy__label">Size</p>
          <SizePicker product={product} value={size} disabled={soldOut} onChange={(next) => { setSize(next); setNeedsSize(false); setAdded(false); }} />
          {needsSize ? <p className="jt-error" role="alert" style={{ marginTop: 10 }}>Choose a size first</p> : null}
        </div>
        <div className="jt-buy__actions">
          {added ? <Link href="/cart" className="jt-btn" onClick={onClose}>Added. View cart</Link>
            : <button type="button" className="jt-btn" disabled={soldOut} onClick={add}>{soldOut ? "Sold out" : "Add to cart"}</button>}
          <Link href={`/product/${product.slug}`} className="jt-btn jt-btn--line" onClick={onClose}>See full details</Link>
        </div>
      </div>
    </div>}
  </Modal>;
}
