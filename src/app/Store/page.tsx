import type { Metadata } from "next";
import Footer from "@/components/Footer";
import ProductBrowser from "@/components/ProductBrowser";
import { getServerHome, getServerProducts } from "@/lib/serverCatalog";
import type { FirebaseProduct } from "@/lib/productService";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Store",
  description: "Shades, watches, chains, caps, shoes and pants from JITTOK.",
  alternates: { canonical: "https://jittok.in/Store" },
};

export default async function StorePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [query, { content }, all] = await Promise.all([searchParams, getServerHome(), getServerProducts()]);
  const products = all.filter((product) => Boolean(product.storeCategory));
  const filters = content.storeCategoriesList
    .map((item) => ({ id: item.slug, name: item.name, slugs: products.filter((product) => product.storeCategory === item.slug).map((product) => product.slug) }))
    .filter((item) => item.slugs.length > 0);
  const wanted = query.line ?? query.category;
  const initial = typeof wanted === "string" ? wanted : "";

  return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <div className="jt-head"><h1 className="jt-title">Store</h1></div>
      <ProductBrowser key={initial} products={JSON.parse(JSON.stringify(products)) as FirebaseProduct[]} filters={filters} initialFilter={initial}
        empty={{ title: "Accessories are coming soon", text: "Shades, caps, chains and more are on the way. The tees are ready now." }} />
    </div></main>
    <Footer />
  </>;
}
