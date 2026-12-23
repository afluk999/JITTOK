"use client";

import { useMemo, useState } from "react";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import type { FirebaseProduct } from "@/lib/productService";

function normalise(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Common spellings that should still find something.
const corrections: Record<string, string[]> = {
  tshrt: ["tshirt", "tee", "shirt"], tshrit: ["tshirt", "tee", "shirt"], tshirt: ["tshirt", "tee", "shirt"], tee: ["tshirt", "tee", "shirt"], tees: ["tshirt", "tee", "shirt"],
  hodi: ["hoodie"], hoodi: ["hoodie"], hoody: ["hoodie"], pant: ["pants"], swetpant: ["pants"], swetpants: ["pants"], accesory: ["accessories"],
};

// Every word has to match somewhere, so "black waffle" finds the black waffle tee.
function matches(query: string, product: FirebaseProduct) {
  const text = normalise([product.name, product.variant, product.category, product.collection, product.storeCategory, product.description].filter(Boolean).join(" "));
  return query.split(/\s+/).map(normalise).filter(Boolean).every((word) => text.includes(word) || (corrections[word] ?? []).some((other) => text.includes(other)));
}

export default function SearchProducts({ products }: { products: FirebaseProduct[] }) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => products.filter((product) => matches(query, product)), [products, query]);
  return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <h1 className="jt-title">Search</h1>
      <div className="jt-track">
        <label className="jt-sr" htmlFor="search">Search products</label>
        <input id="search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try black waffle" autoComplete="off" style={{ textTransform: "none" }} />
      </div>
      <p className="jt-toolbar" role="status">{results.length} {results.length === 1 ? "product" : "products"}</p>
      {results.length > 0
        ? <div className="jt-grid">{results.map((product) => <ProductCard key={product.slug} product={product} />)}</div>
        : <div className="jt-empty"><h2>No match for “{query.trim()}”</h2><p>Try a colour or a style, like white or ringer.</p><button type="button" className="jt-btn" onClick={() => setQuery("")}>Show everything</button></div>}
    </div></main>
    <Footer />
  </>;
}
