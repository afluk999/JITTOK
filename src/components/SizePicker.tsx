"use client";

import { getProductSizes, type FirebaseProduct } from "@/lib/productService";

export default function SizePicker({ product, value, onChange, disabled }: { product: FirebaseProduct; value: string; onChange: (size: string) => void; disabled?: boolean }) {
  return <div className="jt-sizes" role="group" aria-label="Size">
    {getProductSizes(product).map((size) => (
      <button key={size} type="button" className="jt-size" aria-pressed={value === size}
        disabled={disabled || product.sizeStock?.[size] === 0} onClick={() => onChange(size)}>{size}</button>
    ))}
  </div>;
}
