import type { Metadata } from "next";
import Footer from "@/components/Footer";
import ProductBrowser from "@/components/ProductBrowser";
import { getServerHome, getServerProducts } from "@/lib/serverCatalog";
import { getProductCollection, type FirebaseProduct } from "@/lib/productService";
import { getLineProducts } from "@/lib/shopLines";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "All T-Shirts and Streetwear",
  description: "Shop every JITTOK tee: ringer, waffle, slub and henley. Free shipping on prepaid orders and cash on delivery across India.",
  alternates: { canonical: "https://jittok.in/collections" },
};

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<{ line?: string | string[] }> }) {
  const [{ line }, { content }, all] = await Promise.all([searchParams, getServerHome(), getServerProducts()]);
  const products = [...all].sort((a, b) => (a.homepageOrder ?? 999) - (b.homepageOrder ?? 999));
  // Only categories that have something in them get a button.
  const filters = [
    ...content.shopLines.map((item) => ({ id: item.id, name: item.name, slugs: getLineProducts(item, products).map((product) => product.slug) })),
    ...content.collectionsList.map((item) => ({ id: item.slug, name: item.name, slugs: products.filter((product) => getProductCollection(product) === item.slug).map((product) => product.slug) })),
  ].filter((item) => item.slugs.length > 0);
  const initial = typeof line === "string" ? line : "";

  return <>
    <main className="jt jt-page"><div className="jt-wrap">
      <div className="jt-head"><h1 className="jt-title">Collection</h1></div>
      <ProductBrowser key={initial} products={JSON.parse(JSON.stringify(products)) as FirebaseProduct[]} filters={filters} initialFilter={initial}
        empty={{ title: "The next drop is on its way", text: "There is nothing to show right now. Message us on WhatsApp to hear about it first." }} />
    </div></main>
    <Footer />
  </>;
}
