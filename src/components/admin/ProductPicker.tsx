"use client";

import { useState } from "react";
import { Dialog, MoveButtons, moved, preview } from "@/components/admin/ui";
import { getProductImage, type AdminProduct } from "@/lib/productService";

export const productLabel = (product: AdminProduct) => product.variant ? `${product.name}, ${product.variant}` : product.name;

export function ProductThumb({ product }: { product: AdminProduct }) {
  const photo = getProductImage(product, "front")?.url;
  // eslint-disable-next-line @next/next/no-img-element -- a small preview for the owner, not part of the shop
  return photo ? <img className="ad-thumb" src={preview(photo, 200)} alt="" loading="lazy" /> : <span className="ad-thumb" />;
}

// Tick the shirts you want, then put them in order.
export default function ProductPicker({ title, products, chosen, onChange }: { title: string; products: AdminProduct[]; chosen: string[]; onChange: (slugs: string[]) => void }) {
  const [picking, setPicking] = useState<string[] | null>(null);
  const shown = products.filter((product) => !product.retired && (product.status === "published" || product.status === "sold-out"));
  const items = chosen.flatMap((slug) => shown.find((product) => product.slug === slug) ?? []);

  return <div style={{ display: "grid", gap: 12 }}>
    {items.length > 0 ? <ol className="ad-chosen">{items.map((product, index) => <li key={product.slug}>
      <ProductThumb product={product} /><span>{productLabel(product)}</span>
      <MoveButtons index={index} count={items.length} name={productLabel(product)}
        onMove={(to) => onChange(moved(items, index, to).map(({ slug }) => slug))} onRemove={() => onChange(items.filter((item) => item !== product).map(({ slug }) => slug))} />
    </li>)}</ol> : <p className="ad-muted">No shirts chosen, so this row is not shown.</p>}
    <div><button type="button" className="ad-btn ad-btn--line ad-btn--small" onClick={() => setPicking(items.map(({ slug }) => slug))}>Choose shirts</button></div>

    {picking ? <Dialog title={title} onClose={() => setPicking(null)} footer={<><span>{picking.length} chosen</span>
      <button type="button" className="ad-btn" onClick={() => { onChange(picking); setPicking(null); }}>Use these</button></>}>
      <div className="ad-picks">{shown.map((product) => <label key={product.slug} className="ad-pick">
        <input type="checkbox" checked={picking.includes(product.slug)} onChange={(event) => setPicking(event.target.checked ? [...picking, product.slug] : picking.filter((slug) => slug !== product.slug))} />
        <ProductThumb product={product} /><span>{productLabel(product)}</span>
      </label>)}</div>
    </Dialog> : null}
  </div>;
}
