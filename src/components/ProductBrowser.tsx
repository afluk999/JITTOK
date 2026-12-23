"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { getProductSellingPrice, getProductSizes, isProductSoldOut, type FirebaseProduct } from "@/lib/productService";

export type BrowserFilter = { id: string; name: string; slugs: string[] };
type Sort = "featured" | "new" | "low" | "high";

function createdTime(product: FirebaseProduct) {
  return (product.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
}

// The product list used by Collection, each collection page and Store.
export default function ProductBrowser({ products, filters = [], initialFilter = "", allLabel = "All", empty }: {
  products: FirebaseProduct[]; filters?: BrowserFilter[]; initialFilter?: string; allLabel?: string; empty: { title: string; text: string };
}) {
  const [filter, setFilter] = useState(filters.some((item) => item.id === initialFilter) ? initialFilter : "");
  const [size, setSize] = useState("");
  const [sort, setSort] = useState<Sort>("featured");

  const sizes = useMemo(() => getProductSizes({ sizes: products.flatMap(getProductSizes) }), [products]);

  const shown = useMemo(() => {
    const slugs = filters.find((item) => item.id === filter)?.slugs;
    const matching = products.filter((product) => (!slugs || slugs.includes(product.slug))
      && (!size || (getProductSizes(product).includes(size) && product.sizeStock?.[size] !== 0 && !isProductSoldOut(product))));
    if (sort === "low") matching.sort((a, b) => getProductSellingPrice(a) - getProductSellingPrice(b));
    if (sort === "high") matching.sort((a, b) => getProductSellingPrice(b) - getProductSellingPrice(a));
    if (sort === "new") matching.sort((a, b) => createdTime(b) - createdTime(a));
    return matching;
  }, [products, filters, filter, size, sort]);

  function choose(id: string) {
    setFilter(id);
    // Keeps the choice in the address, so it can be shared or refreshed.
    const url = new URL(window.location.href);
    url.search = id ? `?line=${id}` : "";
    window.history.replaceState(null, "", url);
  }

  if (products.length === 0) return <div className="jt-empty">
    <h2>{empty.title}</h2><p>{empty.text}</p><Link href="/collections" className="jt-btn">See what is in stock</Link>
  </div>;

  return <>
    {filters.length > 0 ? <div className="jt-chips" role="group" aria-label="Category">
      {[{ id: "", name: allLabel }, ...filters].map((item) => (
        <button key={item.id} type="button" className="jt-chip" aria-pressed={filter === item.id} onClick={() => choose(item.id)}>{item.name}</button>
      ))}
    </div> : null}
    <div className="jt-toolbar">
      <p role="status">{shown.length} {shown.length === 1 ? "product" : "products"}</p>
      <div>
        <label><span className="jt-sr">Size</span>
          <select className="jt-select" value={size} onChange={(event) => setSize(event.target.value)}>
            <option value="">All sizes</option>
            {sizes.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label><span className="jt-sr">Sort by</span>
          <select className="jt-select" value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            <option value="featured">Featured</option>
            <option value="new">Newest</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </label>
      </div>
    </div>
    {shown.length > 0
      ? <div className="jt-grid">{shown.map((product) => <ProductCard key={product.slug} product={product} />)}</div>
      : <div className="jt-empty"><h2>Nothing matches yet</h2><p>Try another size or category.</p>
        <button type="button" className="jt-btn" onClick={() => { choose(""); setSize(""); }}>Clear filters</button></div>}
  </>;
}
