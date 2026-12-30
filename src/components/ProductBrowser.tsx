"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import ProductBoxes from "@/components/ProductBoxes";
import { groupColours } from "@/lib/colours";
import { getProductSellingPrice, getProductSizes, isProductSoldOut, type FirebaseProduct } from "@/lib/productService";

export type BrowserFilter = { id: string; name: string; slugs: string[] };
type Sort = "featured" | "new" | "low" | "high";

function createdTime(product: FirebaseProduct) {
  return (product.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
}

// The product list used by Collection, each collection page and Store.
export default function ProductBrowser({ title, products, filters = [], initialFilter = "", allLabel = "All", empty }: {
  title: string; products: FirebaseProduct[]; filters?: BrowserFilter[]; initialFilter?: string; allLabel?: string; empty: { title: string; text: string };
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

  const styles = groupColours(shown).length;

  function choose(id: string) {
    setFilter(id);
    // Keeps the choice in the address, so it can be shared or refreshed.
    const url = new URL(window.location.href);
    url.search = id ? `?line=${id}` : "";
    window.history.replaceState(null, "", url);
  }

  if (products.length === 0) return <>
    <div className="jt-shop"><h1 className="jt-heading">{title}</h1></div>
    <div className="jt-empty">
      <h2>{empty.title}</h2><p>{empty.text}</p><Link href="/collections" className="jt-btn">Shop all styles</Link>
    </div>
  </>;

  return <>
    <div className="jt-shop">
      <h1 className="jt-heading">{filters.find((item) => item.id === filter)?.name ?? title}</h1>
      <p role="status">{styles} {styles === 1 ? "style" : "styles"}</p>
    </div>
    <div className="jt-shopbar">
    {filters.length > 0 ? <div className="jt-chips" role="group" aria-label="Category">
      {[{ id: "", name: allLabel }, ...filters].map((item) => (
        <button key={item.id} type="button" className="jt-chip" aria-pressed={filter === item.id} onClick={() => choose(item.id)}>{item.name}</button>
      ))}
    </div> : null}
      <div className="jt-shopbar__tools">
        <label><span>Size</span>
          <select  value={size} onChange={(event) => setSize(event.target.value)}>
            <option value="">All</option>
            {sizes.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label><span>Sort</span>
          <select  value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            <option value="featured">Featured</option>
            <option value="new">Newest</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </label>
      </div>
    </div>
    {shown.length > 0
      ? <ProductBoxes products={shown} />
      : <div className="jt-empty"><h2>No styles in this size</h2><p>Try another size or category.</p>
        <button type="button" className="jt-btn" onClick={() => { choose(""); setSize(""); }}>Clear filters</button></div>}
  </>;
}
