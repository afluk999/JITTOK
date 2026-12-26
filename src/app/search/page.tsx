import type { Metadata } from "next";
import { getServerProducts } from "@/lib/serverCatalog";
import type { FirebaseProduct } from "@/lib/productService";
import SearchProducts from "./search-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

export default async function SearchPage() {
  const products = await getServerProducts();
  return <SearchProducts products={JSON.parse(JSON.stringify(products)) as FirebaseProduct[]} />;
}
