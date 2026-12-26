import type { Metadata } from "next";
import { getServerProducts } from "@/lib/serverCatalog";
import type { FirebaseProduct } from "@/lib/productService";
import SavedItems from "./saved-items";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Saved items", robots: { index: false, follow: true } };

export default async function AccountPage() {
  const products = await getServerProducts();
  return <SavedItems products={JSON.parse(JSON.stringify(products)) as FirebaseProduct[]} />;
}
