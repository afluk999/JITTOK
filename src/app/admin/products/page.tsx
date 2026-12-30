"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Plus } from "lucide-react";
import { ProductThumb, productLabel } from "@/components/admin/ProductPicker";
import { errorText, Note, PageHead, type Notice } from "@/components/admin/ui";
import { useProducts } from "@/components/admin/useProducts";
import { downloadCsv } from "@/lib/csv";
import { formatPrice } from "@/lib/format";
import { getProductOriginalPrice, getProductSellingPrice, isProductSoldOut, saveProducts, type AdminProduct, type ProductPatch } from "@/lib/productService";

const LOW = 5;
const isLive = (product: AdminProduct) => !product.retired && (product.status === "published" || product.status === "sold-out");
const filters = [
  { id: "live", label: "On the website", test: isLive },
  { id: "low", label: "Low or sold out", test: (product: AdminProduct) => isLive(product) && (isProductSoldOut(product) || product.stock <= LOW) },
  { id: "hidden", label: "Hidden", test: (product: AdminProduct) => !product.retired && !isLive(product) },
  { id: "old", label: "Old tees", test: (product: AdminProduct) => product.retired },
];

function StatusTag({ product }: { product: AdminProduct }) {
  if (product.retired) return <span className="ad-tag">Not on the website</span>;
  if (!isLive(product)) return <span className="ad-tag">Hidden</span>;
  if (isProductSoldOut(product)) return <span className="ad-tag" data-tone="red">Sold out</span>;
  return <span className="ad-tag" data-tone={product.stock <= LOW ? "amber" : "green"}>{product.stock} in stock</span>;
}

export default function ProductsPage() {
  return <Suspense fallback={null}><Products /></Suspense>;
}

function Products() {
  const query = useSearchParams();
  const { products, problem, reload } = useProducts();
  const [filter, setFilter] = useState(() => filters.find(({ id }) => id === query.get("show")) ?? filters[0]);
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(query.has("saved") ? { text: query.get("saved") ? `${query.get("saved")} is saved.` : "Deleted.", tone: "green" } : null);

  if (problem) return <Note notice={{ text: problem, tone: "red" }} />;
  if (!products) return <Note notice={{ text: "Loading" }} />;

  const wanted = search.trim().toLowerCase();
  const shown = products.filter((product) => (wanted ? `${product.name} ${product.variant} ${product.collection ?? ""}`.toLowerCase().includes(wanted) : filter.test(product)));
  const picked = shown.filter((product) => chosen.includes(product.id));

  async function change(items: AdminProduct[], patch: (product: AdminProduct) => ProductPatch, done: string) {
    setBusy(true); setNotice(null);
    try {
      await saveProducts(items.map((product) => ({ product, patch: patch(product) })));
      await reload(); setChosen([]); setPrice(""); setNotice({ text: done, tone: "green" });
    } catch (error) { setNotice({ text: errorText(error), tone: "red" }); }
    finally { setBusy(false); }
  }

  const newPrice = Number(price);
  const count = `${picked.length} ${picked.length === 1 ? "product" : "products"}`;

  return <>
    <PageHead title="Products" text="Press a product to change its photos, price, sizes or texts.">
      <button type="button" className="ad-btn ad-btn--line" onClick={() => downloadCsv("jittok-products.csv", [["Name", "Colour", "Collection", "Status", "Price", "Stock", "Link"],
        ...shown.map((item) => [item.name, item.variant, item.collection, item.status, getProductSellingPrice(item), item.stock, `https://jittok.in/product/${item.slug}`])])}><Download size={16} />Excel list</button>
      <Link className="ad-btn" href="/admin/products/new"><Plus size={17} />Add a product</Link>
    </PageHead>
    <Note notice={notice} />
    <input className="ad-input" type="search" aria-label="Search products" placeholder="Search by name or colour" value={search} onChange={(event) => setSearch(event.target.value)} style={{ marginBottom: 14 }} />
    {wanted ? null : <div className="ad-filters" role="group" aria-label="Show">{filters.map((item) => <button key={item.id} type="button" aria-pressed={item.id === filter.id}
      onClick={() => { setFilter(item); setChosen([]); }}>{item.label} ({products.filter(item.test).length})</button>)}</div>}

    {picked.length > 0 ? <div className="ad-note" role="group" aria-label="Change the chosen products"><div className="ad-row">
      <strong>{count}</strong>
      <button type="button" className="ad-btn ad-btn--line ad-btn--small" disabled={busy} onClick={() => void change(picked, () => ({ status: "published" }), `${count} on the website.`)}>Show</button>
      <button type="button" className="ad-btn ad-btn--line ad-btn--small" disabled={busy} onClick={() => void change(picked, () => ({ status: "draft" }), `${count} hidden.`)}>Hide</button>
      <button type="button" className="ad-btn ad-btn--line ad-btn--small" disabled={busy} onClick={() => void change(picked, () => ({ status: "sold-out" }), `${count} marked sold out.`)}>Sold out</button>
      <input className="ad-input" style={{ width: 130, minHeight: 36 }} type="number" min={1} aria-label="New price for the chosen products" placeholder="New price" value={price} onChange={(event) => setPrice(event.target.value)} />
      <button type="button" className="ad-btn ad-btn--line ad-btn--small" disabled={busy || !(newPrice > 0)}
        onClick={() => void change(picked, (product) => ({ sellingPrice: newPrice, originalPrice: Math.max(product.originalPrice ?? 0, newPrice) }), `${count} now ${formatPrice(newPrice)}.`)}>Set price</button>
    </div></div> : null}

    {shown.length === 0 ? <p className="ad-note">{wanted ? "No product matches your search." : "Nothing here."}</p> : <ul className="ad-list">{shown.map((product) => {
      const old = getProductOriginalPrice(product);
      return <li key={product.id} className="ad-item">
        <ProductThumb product={product} />
        <div>
          <Link className="ad-item__name" href={`/admin/products/edit/${encodeURIComponent(product.id)}`}>{productLabel(product)}</Link>
          <span className="ad-muted">{formatPrice(getProductSellingPrice(product))}{old ? <> <s>{formatPrice(old)}</s></> : null}{product.collection ? `, ${product.collection}` : ""}</span>
        </div>
        <div className="ad-row">
          <StatusTag product={product} />
          {product.retired ? null : <label className="ad-tick"><input type="checkbox" aria-label={`Choose ${productLabel(product)}`} checked={chosen.includes(product.id)}
            onChange={(event) => setChosen(event.target.checked ? [...chosen, product.id] : chosen.filter((id) => id !== product.id))} />Choose</label>}
          <Link className="ad-btn ad-btn--line ad-btn--small" href={`/admin/products/edit/${encodeURIComponent(product.id)}`} aria-label={`Change ${productLabel(product)}`}>Change</Link>
        </div>
      </li>;
    })}</ul>}
  </>;
}
