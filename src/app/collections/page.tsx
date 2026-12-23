import { getServerProducts } from "@/lib/serverCatalog";
import { pageMetadata } from "@/lib/seo";
import type { FirebaseProduct } from "@/lib/productService";
import CollectionsPage from "./collections-client";

export const revalidate = 60;

export const metadata = pageMetadata({
  title: "All T-Shirts & Streetwear",
  description:
    "Browse every JITTOK drop: ringer, raglan, waffle, polo, slub and henley T-shirts in premium streetwear fits, with delivery across India.",
  path: "/collections",
});

export default async function Page() {
  // Sending the products with the page lets Google follow the product links.
  const products = await getServerProducts().catch((error) => {
    console.error("COLLECTIONS PRODUCT LOAD ERROR:", error);
    return [];
  });
  const sorted = [...products].sort((a, b) => (a.homepageOrder ?? 999) - (b.homepageOrder ?? 999));
  return <CollectionsPage initialProducts={JSON.parse(JSON.stringify(sorted)) as FirebaseProduct[]} />;
}
