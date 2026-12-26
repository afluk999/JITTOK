import type { Metadata } from "next";
import { getServerProducts } from "@/lib/serverCatalog";
import { isProductSoldOut, type FirebaseProduct } from "@/lib/productService";
import ThankYou from "./thank-you-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Thank you", robots: { index: false, follow: false } };

export default async function ThankYouPage({ searchParams }: { searchParams: Promise<{ ref?: string | string[] }> }) {
  const { ref } = await searchParams;
  const products = (await getServerProducts().catch(() => [])).filter((product) => !isProductSoldOut(product));
  return <ThankYou reference={typeof ref === "string" ? ref : ""} products={JSON.parse(JSON.stringify(products)) as FirebaseProduct[]} />;
}
